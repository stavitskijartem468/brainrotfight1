"""PvP command relay. Requires Python 3.11+ for TaskGroup and timeout."""
import asyncio
import itertools
import json
import logging
import math
import os
import time
from collections import Counter, OrderedDict, deque
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field

from websockets.legacy.server import serve
from websockets.exceptions import ConnectionClosed

from rankings import Rankings
from barrier import Barrier

LOG = logging.getLogger("pvp")
FIGHTERS = 8
TICK_RATE = 30
STEP = 1 / TICK_RATE
TICKS = 900 * TICK_RATE
COOLDOWN = .76
VERSION = 118


@dataclass(frozen=True, slots=True)
class Config:
    connections: int = 128
    matches: int = 64
    rate: int = 90
    timeout: float = 2
    interval: float = 10
    mode: str = "original"
    diagnostic: frozenset = frozenset()

    @classmethod
    def read(cls):
        def number(key, default, kind=int, maximum=None):
            value = kind(os.getenv("PVP_" + key, str(default)))
            if not 0 < value <= (maximum or 2**31 - 1) or not math.isfinite(value):
                raise ValueError(f"invalid PVP_{key}")
            return value

        if number("TICK_RATE", TICK_RATE) != TICK_RATE:
            raise ValueError("PVP_TICK_RATE must remain 30")
        mode = os.getenv("PVP_METRICS_MODE", "original").lower()
        if mode not in ("original", "production", "diagnostic"):
            raise ValueError("invalid PVP_METRICS_MODE")
        ids = os.getenv("PVP_DIAGNOSTIC_MATCHES", "")
        selected = frozenset(map(int, ids.split(","))) if ids else frozenset()
        if any(i <= 0 for i in selected) or (mode == "diagnostic" and not selected):
            raise ValueError("set PVP_DIAGNOSTIC_MATCHES to positive match IDs")
        interval = number("METRICS_INTERVAL", 10, float)
        if interval < 1:
            raise ValueError("PVP_METRICS_INTERVAL must be at least one second")
        return cls(number("MAX_CONNECTIONS", 128), number("MAX_ACTIVE_MATCHES", 64),
                   number("MESSAGE_RATE_LIMIT", 90, maximum=90),
                   number("SEND_TIMEOUT", 2, float, 2),
                   interval, mode, selected)


config = Config()
clients = set()
rooms = {}
rankings = None
database = None
sequence = itertools.count(1)
match_ids = itertools.count(1)
counts = Counter()


@dataclass(slots=True, eq=False)
class Player:
    ws: object
    fighter: int = -1
    profile: int | None = None
    order: int = 0
    other: "Player | None" = None
    left: bool = False
    ready: float = 0
    vote: int | None = None
    surrender: bool = False
    metrics: dict | None = None
    room: Barrier | None = None
    progress: int = 0
    last_progress: float = -1
    intro_done: bool = False
    sent: int = 0
    outcome: tuple | None = None
    restored: bool = False
    # The first two controls persist. Jump and attack are consumed once.
    controls: list = field(default_factory=lambda: [0, 0, 0, -1])


class Waiting:
    def __init__(self):
        self.groups = {rated: [OrderedDict() for _ in range(FIGHTERS)] for rated in (False, True)}

    def add(self, p):
        p.order = next(sequence)
        self.groups[p.profile is not None][p.fighter][p.order] = p

    def discard(self, p):
        if p.order:
            self.groups[p.profile is not None][p.fighter].pop(p.order, None)
            p.order = 0

    def first(self, p):
        best = None
        for fighter, bucket in enumerate(self.groups[p.profile is not None]):
            if fighter == p.fighter:
                continue
            for q in bucket.values():
                if best is not None and q.order >= best.order:
                    break
                if p.profile is None or q.profile != p.profile:
                    best = q
                    break
        return best

    def __len__(self):
        return sum(len(b) for group in self.groups.values() for b in group)


waiting = Waiting()


def log(level, message, *args):
    try:
        LOG.log(level, message, *args)
    except Exception:
        counts["log_errors"] += 1


def p95(values):
    if values:
        return round(sorted(values)[int(.95 * (len(values)-1))] * 1000, 2)


class Samples:
    __slots__ = ("lag", "send", "slow")

    def __init__(self, limit):
        self.lag = deque(maxlen=limit)
        self.send = deque(maxlen=limit)
        self.slow = 0

    def report(self, label, players):
        rtt = [ws.latency for ws in players if getattr(ws, "latency", 0)]
        log(logging.INFO, "%s n=%d lag95_ms=%s send95_ms=%s rtt95_ms=%s sustained_lag=%d",
            label, len(self.lag), p95(self.lag), p95(self.send), p95(rtt), self.slow)
        self.lag.clear()
        self.send.clear()
        self.slow = 0


aggregate = Samples(4096)


async def reporter():
    while True:
        await asyncio.sleep(config.interval)
        label = (f"clients={len(clients)} matches={len(rooms)} waiting={len(waiting)} "
                 f"counters={dict(counts)}")
        aggregate.report(label, clients)
        counts.clear()


async def db_call(fn, *args):
    # Embedded callers may supply a connection owned by the current thread.
    if database is None:
        return fn(*args)
    return await asyncio.get_running_loop().run_in_executor(database, fn, *args)


class Broadcast:
    """One immutable packet in flight. Both writers must finish before reuse."""
    __slots__ = ("ready", "done", "packet", "pending")

    def __init__(self):
        self.ready = asyncio.Event(), asyncio.Event()
        self.done = asyncio.Event()
        self.packet = None
        self.pending = 0

    async def writer(self, ready, send):
        while True:
            await ready.wait()
            ready.clear()
            await send(self.packet)
            self.pending -= 1
            if not self.pending:
                self.done.set()

    async def send(self, packet):
        self.packet = packet
        self.pending = 2
        self.done.clear()
        async with asyncio.timeout(config.timeout):
            self.ready[0].set()
            self.ready[1].set()
            await self.done.wait()


async def send_once(ws, message):
    async with asyncio.timeout(config.timeout):
        await ws.send(message)


ROUND_FINISHED = object()


async def relay(a, b, mid):
    pair = Broadcast()
    frame = ["tick", 0, a.controls, b.controls]
    encode = json.JSONEncoder(separators=(",", ":")).encode
    detailed = config.mode == "original" or (
        config.mode == "diagnostic" and mid in config.diagnostic)
    samples = Samples(300) if detailed else aggregate
    interval = max(1, round(config.interval * TICK_RATE))
    late = 0
    tick = -1
    player_sends = [deque(maxlen=300), deque(maxlen=300)]

    async def send_measured(p, seat, packet):
        started = time.monotonic()
        await p.ws.send(packet)
        if detailed:
            player_sends[seat].append(time.monotonic() - started)

    def report_players():
        for seat, p in enumerate((a, b)):
            metrics, p.metrics = p.metrics, None
            if metrics and metrics["window_ms"]:
                metrics["fps"] = round(metrics["frames"] * 1000 / metrics["window_ms"], 1)
                metrics["tick_hz"] = round(metrics["packets"] * 1000 / metrics["window_ms"], 1)
            log(logging.INFO, "pvp_metrics %s", json.dumps(dict(
                match=mid, tick=tick+1, seat=seat, connections=len(clients),
                server_late_p95_ms=p95(samples.lag), send_p95_ms=p95(player_sends[seat]),
                rtt_ms=round((getattr(p.ws, "latency", 0) or 0) * 1000, 1) or None,
                client=metrics), separators=(",", ":")))
            player_sends[seat].clear()

    async with asyncio.TaskGroup() as group:
        left = group.create_task(pair.writer(pair.ready[0], lambda packet: send_measured(a, 0, packet)))
        right = group.create_task(pair.writer(pair.ready[1], lambda packet: send_measured(b, 1, packet)))
        try:
            deadline = time.monotonic()
            for tick in range(TICKS):
                if a.room.phase == "finishing":
                    return ROUND_FINISHED
                if a.surrender or b.surrender:
                    return -1 if a.surrender and b.surrender else int(a.surrender)
                if a.vote is not None and b.vote is not None:
                    return a.vote if a.vote == b.vote else None
                if a.left or b.left:
                    return None
                now = time.monotonic()
                lag = max(0, now - deadline)
                late = late + 1 if lag >= STEP else 0
                if late == TICK_RATE:
                    aggregate.slow += 1
                    if detailed:
                        samples.slow += 1
                frame[1] = tick
                packet = encode(frame)
                # No await before reset. Commands arriving during sends belong
                # to the next tick, even when one writer is blocked.
                a.controls[2] = b.controls[2] = 0
                a.controls[3] = b.controls[3] = -1
                started = time.monotonic()
                a.sent = b.sent = tick + 1
                await pair.send(packet)
                elapsed = time.monotonic() - started
                aggregate.lag.append(lag)
                aggregate.send.append(elapsed)
                if detailed:
                    samples.lag.append(lag)
                    samples.send.append(elapsed)
                if detailed and (tick + 1) % interval == 0:
                    report_players()
                    samples.report(f"match={mid} tick={tick+1}", (a.ws, b.ws))
                deadline += STEP
                await asyncio.sleep(max(0, deadline - time.monotonic()))
        finally:
            left.cancel()
            right.cancel()
            if detailed and samples.lag:
                report_players()
                samples.report(f"match={mid} final", (a.ws, b.ws))


async def finish_player(p, reason):
    try:
        if not p.left:
            await send_once(p.ws, json.dumps(["end", reason]))
    except (TimeoutError, ConnectionClosed):
        counts["end_failed"] += 1
    finally:
        await p.ws.close()


async def match(a, b, mid):
    winner = None
    rated = a.profile is not None
    try:
        day = rankings.day()
        await a.room.run()
        while True:
            result = await relay(a, b, mid)
            if result is not ROUND_FINISHED:
                winner = result
                break
            winner = await a.room.finish_round()
            if winner is not None:
                break
        if rated and winner is not None:
            # Sole write site. No retry on ambiguous I/O failure.
            try:
                await db_call(rankings.record, (a.profile, b.profile), winner, day)
            except Exception as exc:
                counts["rating_errors"] += 1
                log(logging.ERROR, "match=%d ranking error: %r", mid, exc)
    except* (ConnectionClosed, TimeoutError):
        counts["send_failed"] += 1
    finally:
        a.other = b.other = None

        def reason(i, p):
            if winner is None:
                return "loading_cancelled" if a.room.phase != "fight" else "disconnect"
            return "draw" if winner == -1 else "win" if winner == i else "loss"

        results = await asyncio.gather(finish_player(a, reason(0, a)),
                                       finish_player(b, reason(1, b)), return_exceptions=True)
        for result in results:
            if isinstance(result, BaseException):
                counts["close_errors"] += 1
                log(logging.WARNING, "match=%d cleanup: %r", mid, result)


def completed(mid, task):
    rooms.pop(mid, None)
    if not task.cancelled() and (exc := task.exception()) is not None:
        counts["match_errors"] += 1
        log(logging.ERROR, "match=%d failed: %r", mid, exc)


def command(p, v, now):
    if not isinstance(v, list):
        return False
    if v and v[0] == "metrics":
        if len(v) == 6 and all(type(n) is int and 0 <= n <= 60000 for n in v[1:]):
            p.metrics = dict(zip(("window_ms", "frames", "packets", "max_gap_ms", "gaps_over_70ms"), v[1:]))
        return True
    if v == ["leave"]:
        p.surrender = True
        return True
    if len(v) == 2 and v[0] == "finished" and type(v[1]) is int and v[1] in (0, 1):
        if p.vote is None:
            p.vote = v[1]
        return True
    if len(v) != 4:
        return False
    x, down, jump, attack = v
    if type(x) is not int or type(down) is not int or type(jump) is not int or type(attack) is not int:
        return False
    if not (-1 <= x <= 1 and 0 <= down <= 1 and 0 <= jump <= 1 and -1 <= attack <= 7):
        return False
    state = p.controls
    state[0], state[1] = x, down
    if jump:
        state[2] = 1
    if attack >= 0 and now >= p.ready:
        state[3] = attack
        p.ready = now + COOLDOWN
    return True


async def connect(ws):
    if len(clients) >= config.connections or ws.path != "/pvp":
        counts["refused"] += 1
        return await ws.close(1008)
    clients.add(ws)
    counts["accepted"] += 1
    p = Player(ws)
    try:
        async with asyncio.timeout(8):
            hello = json.loads(await ws.recv())
        if not isinstance(hello, list) or len(hello) not in (3, 4):
            return
        if len(hello) == 3 and hello[0] == "ratings" and type(hello[2]) is bool:
            view = await db_call(rankings.lookup, hello[1], hello[2])
            await send_once(ws, json.dumps(["ratings", *view]))
            return
        kind, version, fighter = hello[:3]
        if (kind != "join" or type(version) is not int or version != VERSION
                or type(fighter) is not int or not 0 <= fighter < FIGHTERS):
            return
        p.fighter = fighter
        if len(hello) == 4:
            p.profile = await db_call(rankings.profile, hello[3])
        if ws.closed:
            return
        other = waiting.first(p)
        if other is None:
            waiting.add(p)
            await send_once(ws, '["waiting"]')
        else:
            if len(rooms) >= config.matches:
                counts["match_limit"] += 1
                return await ws.close(1013)
            waiting.discard(other)
            p.other, other.other = other, p
            Barrier((other, p))
            mid = next(match_ids)
            task = asyncio.create_task(match(other, p, mid))
            rooms[mid] = task
            task.add_done_callback(lambda t: completed(mid, t))
        since = time.monotonic()
        count = 0
        async for message in ws:
            now = time.monotonic()
            if now - since >= 1:
                count = 0
                since = now
            count += 1
            if count > config.rate:
                counts["rate_limit"] += 1
                break
            v = json.loads(message)
            if p.room and isinstance(v, list) and v and v[0] in ("round_end", "round_ready"):
                await p.room.accept(p, v, now)
                continue
            if isinstance(v, list) and v and v[0] == "finished":
                continue
            if p.room and p.room.phase != "fight":
                if v == ["leave"]:
                    break
                await p.room.accept(p, v, now)
                continue
            if isinstance(v, list) and v and v[0] in (
                "loading_progress", "loading_cancelled", "clock", "player_ready", "intro_finished"
            ):
                continue
            if p.other is not None and not command(p, v, now):
                break
    except (ConnectionClosed, TimeoutError, ValueError, RecursionError) as exc:
        counts[type(exc).__name__] += 1
    except Exception as exc:
        counts["handler_errors"] += 1
        log(logging.ERROR, "handler error: %r", exc)
    finally:
        p.left = True
        if p.room:
            p.room.cancel()
        waiting.discard(p)
        clients.discard(ws)
        counts["disconnected"] += 1


async def main():
    global rankings, database, config
    config = Config.read()
    logging.basicConfig(level=logging.WARNING)
    LOG.setLevel(logging.INFO)
    with ThreadPoolExecutor(max_workers=1, thread_name_prefix="rankings") as pool:
        database = pool
        rankings = await db_call(Rankings)
        reports = asyncio.create_task(reporter())
        try:
            async with serve(connect, "127.0.0.1", 18713, max_size=256, max_queue=8,
                             compression=None, ping_interval=8, ping_timeout=10, close_timeout=2):
                await asyncio.Future()
        finally:
            reports.cancel()
            await asyncio.gather(reports, *tuple(rooms.values()), return_exceptions=True)
            await db_call(rankings.close)
            database = None


if __name__ == "__main__":
    asyncio.run(main())
