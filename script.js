const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let TAILLE = 14;
let LARGEUR = TAILLE * 0.6;
const RAMPE = ' .:-=+*#%@';
let CAMERA = [0, 0, -2];
let colonnes, lignes;
let angleH = 0;
let angleV = 0;
let angleLune=0;
let cameraActuelle;
let lune;

document.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowLeft')  angleH -= 0.05;
  if (e.key === 'ArrowRight') angleH += 0.05;
  if (e.key === 'ArrowUp')    angleV += 0.05;
  if (e.key === 'ArrowDown')  angleV -= 0.05;
  if (e.key === '-') CAMERA[2] -= 0.1;
  if (e.key === '+') CAMERA[2] += 0.1;

  angleV = Math.max(-1.5, Math.min(1.5, angleV));

  if (e.key.startsWith('Arrow')) e.preventDefault();
});


function redimensionner() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    colonnes = Math.floor(canvas.width / LARGEUR);
    lignes = Math.floor(canvas.height / TAILLE);
}
redimensionner();
window.addEventListener('resize', redimensionner);

const curseur = document.getElementById('taille');

curseur.addEventListener('input', function () {
    TAILLE = Number(curseur.value);
    LARGEUR = TAILLE * 0.6;
    redimensionner();
});

// ---------- petits outils pour les vecteurs 3D [x, y, z] ----------
function longueur(v) { return Math.hypot(v[0], v[1], v[2]); }
function normaliser(v) { const l = longueur(v); return [v[0] / l, v[1] / l, v[2] / l]; }
function scalaire(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

const SOLEIL = normaliser([1, 0.4, -2]);
const RAYON_LUNE = 0.175;

function versLune(p) {
    return [p[0] - lune[0], p[1] - lune[1], p[2] - lune[2]];
}

function distanceLune(p) {
    return longueur(versLune(p)) - RAYON_LUNE;
}

function distanceScene(p) {
    const dPlanete = longueur(p) - 1;
    return Math.min(dPlanete, distanceLune(p));
}

function tournerX(v, angle) {
    const yprime = Math.cos(angle) * v[1] - Math.sin(angle) * v[2];
    const zprime = Math.sin(angle) * v[1] + Math.cos(angle) * v[2];
    return [v[0], yprime, zprime];
}

function tournerY(v,angle){
    const vprime= Math.cos(angle)*v[0] - Math.sin(angle)*v[2];
    const zprime= Math.sin(angle)*v[0] + Math.cos(angle)*v[2];
    return [vprime, v[1], zprime];
}

function hasard(x, y, z) {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
}

function lisser(k) { return k * k * (3 - 2 * k); }
function lerp(a, b, k) { return a + (b - a) * k; }

function bruit(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fx = lisser(x - ix), fy = lisser(y - iy), fz = lisser(z - iz);

    const a = lerp(hasard(ix, iy, iz), hasard(ix + 1, iy, iz), fx);
    const b = lerp(hasard(ix, iy + 1, iz), hasard(ix + 1, iy + 1, iz), fx);
    const c = lerp(hasard(ix, iy, iz + 1), hasard(ix + 1, iy, iz + 1), fx);
    const d = lerp(hasard(ix, iy + 1, iz + 1), hasard(ix + 1, iy + 1, iz + 1), fx);

    return lerp(lerp(a, b, fy), lerp(c, d, fy), fz);
}

function fbm(x, y, z) {
    let echelle=1;
    let force=0.5;
    let somme=0;
    for(let couche=0; couche<4; couche++){
        somme=somme+bruit(x*echelle,y*echelle,z*echelle)*force;
        echelle=echelle*2;
        force=force*0.5;
    }
    return somme/0.9375;
}

function crateres(q) {
    const K = 6;
    const px = q[0] * K, py = q[1] * K, pz = q[2] * K;
    const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);

    let creux = 0, bord = 0;

    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
                const bx = ix + dx, by = iy + dy, bz = iz + dz;

                if (hasard(bx, by, bz) < 0.5) continue;

                const cx = bx + hasard(bx + 1, by, bz);
                const cy = by + hasard(bx, by + 1, bz);
                const cz = bz + hasard(bx, by, bz + 1);

                const rayon = 0.2 + 0.4 * hasard(bx + 3, by, bz);

                const d = Math.hypot(px - cx, py - cy, pz - cz);

                if (d < rayon) creux = 1;
                if (Math.abs(d - rayon) < 0.07) bord = 1;
            }
        }
    }
    return [creux, bord];
}

function caractere(x, y, t) {
    const u = (x * LARGEUR - canvas.width / 2) / (canvas.height / 2);
    const v = -(y * TAILLE - canvas.height / 2) / (canvas.height / 2);

    const camera = cameraActuelle;
    const dir = tournerY(tournerX(normaliser([u, v, 1.5]), angleV), angleH);

    let d = 0;
    let couleur= [20,60,170];
    for (let i = 0; i < 40; i++) {
        const p = [camera[0] + dir[0] * d, camera[1] + dir[1] * d, camera[2] + dir[2] * d];
        const dist = distanceScene(p);

        if (dist < 0.001) {
            if (distanceLune(p) < 0.01) {
                const normaleLune = normaliser(versLune(p));
                const lLune = 0.4 + 0.6 * Math.max(0, scalaire(normaleLune, SOLEIL));
                const chLune = RAMPE[Math.round(lLune * (RAMPE.length - 1))];
                const qLune = tournerY(normaleLune, -angleLune);
                const mers = fbm(qLune[0] * 3 + 100, qLune[1] * 3, qLune[2] * 3);
                const sombre = Math.max(0, Math.min(1, (mers - 0.5) / 0.1));
                let gris = [lerp(175, 95, sombre), lerp(175, 95, sombre), lerp(170, 100, sombre)];
                const [creux, bord] = crateres(qLune);
                const facteur = 1 - 0.3 * creux + 0.35 * bord;
                gris = [gris[0] * facteur, gris[1] * facteur, gris[2] * facteur];
                return [chLune, `rgb(${gris[0] * lLune}, ${gris[1] * lLune}, ${gris[2] * lLune})`];
            }
           
            const normale = normaliser(p);
            const q = tournerY(normale, t * 0.3);
            const qNuage=tournerY(normale, t*0.5);
            const l = 0.4 + 0.6 * Math.max(0, scalaire(normale, SOLEIL));
            const ch = RAMPE[Math.round(l * (RAMPE.length - 1))];
            const altitude=fbm(q[0]*2.5, q[1]*2.5, q[2]*2.5);
            const nuages=fbm(qNuage[0]*4+50, qNuage[1]*4, qNuage[2]*4);
            const couverture=Math.max(0, Math.min(1, (nuages - 0.6) / 0.15));

            if (altitude <= 0.45) {
                couleur = [10, 35, 110];
            }
            else if(altitude<=0.50){
                couleur= [30, 90, 190];
            }
            else if(altitude<=0.52){
                couleur =[210, 190, 120];
            }
            else if(altitude<=0.62){
                couleur= [50, 120, 45];
            }
            else if(altitude<=0.70){
                couleur= [120, 95, 70];
            }
            else if(altitude>0.70){
                couleur= [240, 240, 240];
            }

            const irregularite = fbm(q[0] * 5 + 20, q[1] * 5, q[2] * 5);
            const limite = 0.8 + (irregularite - 0.5) * 0.3;
            if (Math.abs(normale[1]) > limite) {
                couleur = [255, 255, 255];
            }
            
            couleur = [lerp(couleur[0], 255, couverture), lerp(couleur[1], 255, couverture), lerp(couleur[2], 255, couverture)];

            const r = couleur[0] * l;
            const g = couleur[1] * l;
            const b = couleur[2] * l;
            return [ch, `rgb(${r}, ${g}, ${b})`];
        }

        d += dist;
        if (d > 10) break;
    }
    const alignement = scalaire(dir, SOLEIL);

    if (alignement > 0.9985) {
        return ['@', 'rgb(255, 245, 200)'];
    }
    if (alignement > 0.99) {
        const force = (alignement - 0.99) / 0.0085;
        const ch = RAMPE[1 + Math.round(force * 6)];
        return [ch, `rgb(${255 * force}, ${180 * force}, ${60 * force})`];
    }

    const bx = Math.floor(dir[0] * 80);
    const by = Math.floor(dir[1] * 80);
    const bz = Math.floor(dir[2] * 80);

    if (hasard(bx, by, bz) > 0.995) {
        const eclat = hasard(bx + 7, by, bz);
        const scintille = 0.6 + 0.4 * Math.sin(t * 3 + eclat * 50);
        const lum = Math.round(255 * scintille);
        const ch = eclat > 0.7 ? '*' : '.';
        return [ch, `rgb(${lum}, ${lum}, ${lum})`];
    }

    return [' ', '#000'];
}

function dessiner(temps) {
    const t = temps / 1000;
    cameraActuelle = tournerY(tournerX(CAMERA, angleV), angleH);
    angleLune=t*0.2;
    lune=[-1.5*Math.cos(angleLune),1,1.5*Math.sin(angleLune)];
    const fps = 1000 / (temps - (dessiner.dernier || temps - 16));
    dessiner.dernier = temps;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = TAILLE + 'px monospace';
    ctx.textBaseline = 'top';
    for (let y = 0; y < lignes; y++) {
        for (let x = 0; x < colonnes; x++) {
            const [ch, couleur] = caractere(x, y, t);
            if (ch === ' ') continue;
            ctx.fillStyle = couleur;
            ctx.fillText(ch, x * LARGEUR, y * TAILLE);
        }
    }
    ctx.fillStyle = '#0f0';
    ctx.font = '20px monospace';
    ctx.fillText(Math.round(fps) + ' fps', 10, 10);
    requestAnimationFrame(dessiner);
}
requestAnimationFrame(dessiner);