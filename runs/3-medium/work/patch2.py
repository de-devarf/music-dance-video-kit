p = 'work/page/main.js'
s = open(p, encoding='utf8').read()
def rep(a, b):
    global s
    assert s.count(a) >= 1, a[:70]
    s = s.replace(a, b)
rep("0, 1.6 + r() * 1.2, 26, 0);", "0, 1.1 + r() * 0.9, 26, 0);")
rep("crackMat.color.setRGB(1, 1, 1).multiplyScalar(0.9 + 5 * hit(t, 11.18, 6) + 7 * hit(t, 11.98, 5));", "crackMat.color.setRGB(1, 1, 1).multiplyScalar(0.55 + 4 * hit(t, 11.18, 6) + 5 * hit(t, 11.98, 5));")
rep("crackMat.color.setRGB(1, 1, 1).multiplyScalar(0.8 + 5 * (h1 + h2) + 6 * ss(t, 54.2, 54.4));", "crackMat.color.setRGB(1, 1, 1).multiplyScalar(0.5 + 3 * (h1 + h2) + 5 * ss(t, 54.2, 54.4));")
rep("q.q.visible = q.crown.visible = showBoard && t > 28.7;", "q.q.visible = q.crown.visible = t < 32 && t > 28.7;")
rep("else cyc.material.color.setRGB(0.28, 0.28, 0.32);", "else cyc.material.color.setRGB(0.1, 0.1, 0.13);")
open(p, 'w', encoding='utf8').write(s)
print('ok')
