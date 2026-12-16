import hashlib
import math
import os
import re
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path


class Rankings:
    def __init__(self):
        self.db = sqlite3.connect(Path(os.environ.get('STATE_DIRECTORY', '.')) / 'rankings.sqlite')
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS profiles (
                id INTEGER PRIMARY KEY,
                token TEXT UNIQUE NOT NULL
            );
            CREATE TABLE IF NOT EXISTS ratings (
                player INTEGER NOT NULL,
                period TEXT NOT NULL,
                elo INTEGER NOT NULL DEFAULT 1000,
                wins INTEGER NOT NULL DEFAULT 0,
                losses INTEGER NOT NULL DEFAULT 0,
                draws INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (player, period)
            );
            CREATE INDEX IF NOT EXISTS ratings_top
                ON ratings(period, elo DESC, player);
        """)

    def profile(self, token):
        if not isinstance(token, str) or not re.fullmatch('[a-f0-9]{64}', token):
            raise ValueError('invalid profile')
        digest = hashlib.sha256(token.encode()).hexdigest()
        row = self.db.execute('SELECT id FROM profiles WHERE token=?', (digest,)).fetchone()
        if row is not None:
            return row[0]
        with self.db:
            self.db.execute('INSERT OR IGNORE INTO profiles(token) VALUES (?)', (digest,))
        return self.db.execute('SELECT id FROM profiles WHERE token=?', (digest,)).fetchone()[0]

    @staticmethod
    def day():
        return datetime.now(timezone(timedelta(hours=3))).date().isoformat()

    def totals(self, player, period):
        return self.db.execute(
            'SELECT elo,wins,losses,draws FROM ratings WHERE player=? AND period=?',
            (player, period)
        ).fetchone() or (1000, 0, 0, 0)

    def record(self, players, winner, day):
        with self.db:
            for period in ('all', day):
                rows = [self.totals(p, period) for p in players]
                for i, player in enumerate(players):
                    elo, wins, losses, draws = rows[i]
                    score = .5 if winner == -1 else int(i == winner)
                    expected = 1 / (1 + 10 ** (max(-4000, min(4000, rows[1-i][0]-elo)) / 400))
                    raw = (32 if wins + losses + draws < 10 else 16) * (score - expected)
                    delta = int(math.copysign(math.floor(abs(raw) + .5), raw))
                    self.db.execute('INSERT OR REPLACE INTO ratings VALUES (?,?,?,?,?,?)',
                                    (player, period, elo+delta, wins+(score==1),
                                     losses+(score==0), draws+(score==.5)))

    def lookup(self, token, daily):
        return self.view(self.profile(token), daily)

    def close(self):
        self.db.close()

    def view(self, player, daily):
        period = self.day() if daily else 'all'
        top = self.db.execute(
            'SELECT player,elo,wins,losses,draws FROM ratings WHERE period=? ORDER BY elo DESC,player LIMIT 20',
            (period,)
        ).fetchall()
        return [player, self.totals(player, period), top]
