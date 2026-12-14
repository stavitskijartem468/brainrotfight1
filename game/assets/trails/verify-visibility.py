"""Run from this directory against the local lab server."""
from browser import b, f, pw

try:
    measurements = f.evaluate("""async () => {
        ui('layout').value = 'one';
        const result = [];
        for (const left of [false, true, false]) {
            ui('left').checked = left;
            await poseAt(7, 5, 17, 30);
            const root = actors[7].root;
            const offsets = ['Nose', 'NearHand', 'FarHand'].map(name =>
                root.getObjectByName(name).getWorldPosition(new THREE.Vector3()).x - root.position.x
            );
            result.push([left, action.dir, ...offsets]);
        }
        return result;
    }""")
    for left, direction, nose, near, far in measurements:
        assert direction == (-1 if left else 1)
        assert nose * direction > 0 and min(near * direction, far * direction) > 1
    print(measurements)
finally:
    b.close()
    pw.stop()
