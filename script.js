const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const TAILLE = 14;
const LARGEUR = TAILLE * 0.6;
const RAMPE = ' .:-=+*#%@';
let colonnes, lignes;

function redimensionner() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    colonnes = Math.floor(canvas.width / LARGEUR);
    lignes = Math.floor(canvas.height / TAILLE);
}
redimensionner();
window.addEventListener('resize', redimensionner);

// ---------- petits outils pour les vecteurs 3D [x, y, z] ----------
function longueur(v) { return Math.hypot(v[0], v[1], v[2]); }
function normaliser(v) { const l = longueur(v); return [v[0] / l, v[1] / l, v[2] / l]; }
function scalaire(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

function distanceScene(p) {
    return longueur(p) - 1;
}

function caractere(x, y, t) {
    const u = (x * LARGEUR - canvas.width / 2) / (canvas.height / 2);
    const v = -(y * TAILLE - canvas.height / 2) / (canvas.height / 2);

    const camera = [0, 0, -3];
    const dir = normaliser([u, v, 1.5]);

    let d = 0;
    for (let i = 0; i < 40; i++) {
        const p = [camera[0] + dir[0] * d, camera[1] + dir[1] * d, camera[2] + dir[2] * d];
        const dist = distanceScene(p);

        if (dist < 0.001) {
            const normale = normaliser(p);
            const lumiere = normaliser([Math.sin(t), 0.5, -Math.cos(t)]);
            const l = 0.1 + 0.9 * Math.max(0, scalaire(normale, lumiere));
            const ch = RAMPE[Math.round(l * (RAMPE.length - 1))];
            const r = 20 * l;
            const g = 60 * l;
            const b = 170 * l;
            return [ch, `rgb(${r}, ${g}, ${b})`];
        }

        d += dist;
        if (d > 10) break;
    }
    return [' ', `rgb(${0}, ${0}, ${0})`];
}

function dessiner(temps) {
    const t = temps / 1000;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = TAILLE + 'px monospace';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff';
    for (let y = 0; y < lignes; y++) {
        for (let x = 0; x < colonnes; x++) {
            const [a, b] = caractere(x,y,t);
            ctx.fillStyle=b;
            ctx.fillText(a, x * LARGEUR, y * TAILLE);
        }
    }
    requestAnimationFrame(dessiner);
}
requestAnimationFrame(dessiner);