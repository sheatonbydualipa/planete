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

const SOLEIL = normaliser([1, 0.4, -0.6]);

function distanceScene(p) {
    return longueur(p) - 1;
}

function hasard(x, y, z) {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
}

function caractere(x, y, t) {
    const u = (x * LARGEUR - canvas.width / 2) / (canvas.height / 2);
    const v = -(y * TAILLE - canvas.height / 2) / (canvas.height / 2);

    const camera = [0, 0, -3];
    const dir = normaliser([u, v, 1.5]);

    let d = 0;
    let couleur= [20,60,170];
    for (let i = 0; i < 40; i++) {
        const p = [camera[0] + dir[0] * d, camera[1] + dir[1] * d, camera[2] + dir[2] * d];
        const dist = distanceScene(p);

        

        if (dist < 0.001) {
            const normale = normaliser(p);
            const q = tournerY(normale, t * 0.3);
            const l = 0.1 + 0.9 * Math.max(0, scalaire(normale, SOLEIL));
            const ch = RAMPE[Math.round(l * (RAMPE.length - 1))];
            const bx = Math.floor(q[0] * 4);
            const by = Math.floor(q[1] * 4);
            const bz = Math.floor(q[2] * 4);
            if (hasard(bx, by, bz) > 0.5) {
                couleur = [60, 140, 50];
            }

            if (Math.abs(normale[1]) > 0.8) {       
                couleur = [255, 255, 255];
            }
            if (Math.abs(normale[1]) < -0.8) {       
                couleur = [255, 255, 255];
            }
            
            const r = couleur[0] * l;
            const g = couleur[1] * l;
            const b = couleur[2] * l;
            return [ch, `rgb(${r}, ${g}, ${b})`];
        }

        d += dist;
        if (d > 10) break;
    }
    return [' ', `rgb(${0}, ${0}, ${0})`];
}

function tournerY(v,angle){
    const vprime= Math.cos(angle)*v[0] - Math.sin(angle)*v[2];
    const zprime= Math.sin(angle)*v[0] + Math.cos(angle)*v[2];
    return [vprime, v[1], zprime];
}

function dessiner(temps) {
    const t = temps / 1000;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = TAILLE + 'px monospace';
    ctx.textBaseline = 'top';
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