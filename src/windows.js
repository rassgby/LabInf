// Poste de travail simulé, façon Windows : fichiers, variables d'environnement, installations, terminal. Modèle pur, testé seul.
// Tout passe par reduce() : dans une salle partagée, chacun rejoue les mêmes gestes et voit le même écran.
import * as H from './hadoop.js';
import { HOME, Mo, E, K, abs, base, parent, get, vrai, mkdir, put, list, del, copy, taille, ev } from './fichiers.js';

export { HOME, abs, base, parent, get, vrai, list, taille, ev };
export const DL = `${HOME}\\Downloads`, DOCS = `${HOME}\\Documents`;
export const JDK = { 17: 'jdk-17.0.17.10-hotspot', 11: 'jdk-11.0.29.7-hotspot' }, HV = H.HV, SV = H.SV;
const PF = 'C:\\Program Files';

/** Ce que l'on télécharge. winget : identifiant réel du paquet */
export const LOGICIELS = {
  jdk17: { nom: 'Java JDK 17', f: 'OpenJDK17U-jdk_x64_windows_hotspot_17.0.17_10.msi', s: 176, setup: 'Eclipse Temurin JDK 17', dir: `${PF}\\Eclipse Adoptium\\${JDK[17]}`, opts: [['path', 'Ajouter au PATH', true], ['home', 'Définir la variable JAVA_HOME', false]], winget: 'EclipseAdoptium.Temurin.17.JDK' },
  jdk11: { nom: 'Java JDK 11', f: 'OpenJDK11U-jdk_x64_windows_hotspot_11.0.29_7.msi', s: 167, setup: 'Eclipse Temurin JDK 11', dir: `${PF}\\Eclipse Adoptium\\${JDK[11]}`, opts: [['path', 'Ajouter au PATH', true], ['home', 'Définir la variable JAVA_HOME', false]], winget: 'EclipseAdoptium.Temurin.11.JDK' },
  hadoop: { nom: `Apache Hadoop ${HV}`, f: `hadoop-${HV}.tar.gz`, s: 520 },
  winutils: { nom: 'winutils pour Hadoop', f: 'winutils-hadoop-3.5.0.zip', s: 1 },
  spark: { nom: `Apache Spark ${SV}`, f: `spark-${SV}-bin-hadoop3.tgz`, s: 540 },
  python: { nom: 'Python 3.12', f: 'python-3.12.10-amd64.exe', s: 26, setup: 'Python 3.12', dir: `${HOME}\\AppData\\Local\\Programs\\Python\\Python312`, opts: [['path', 'Add python.exe to PATH', false]], winget: 'Python.Python.3.12' },
  zip7: { nom: '7-Zip', f: '7z2501-x64.exe', s: 2, setup: '7-Zip', dir: `${PF}\\7-Zip`, opts: [], winget: '7zip.7zip' },
};

const VENTES = 'ville,produit,montant\nDakar,riz,42000\nThiès,mil,13500\nDakar,huile,18500\nSaint-Louis,poisson,9000\nZiguinchor,mangue,7500\nDakar,sucre,31000\nThiès,arachide,18000\nSaint-Louis,riz,12000\nZiguinchor,cajou,16500\nDakar,mil,22000\n';
const TEXTE = 'le cluster garde trois copies de chaque bloc\nle namenode garde la carte des blocs\nle calcul va vers la donnée\nle réseau coûte cher\n';
export const SCRIPT = `from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("ventes").getOrCreate()

ventes = spark.read.option("header", True).option("inferSchema", True) \\
    .csv("hdfs://localhost:9000/data/ventes.csv")

ventes.groupBy("ville").sum("montant") \\
    .orderBy("sum(montant)", ascending=False) \\
    .show()

spark.stop()
`;

/** Nom de machine Windows tiré d'un nom lisible : PC Compta 1 → PC-COMPTA1 */
export const nomDe = (t) => t.toUpperCase().normalize('NFD').replace(/[^A-Z0-9 -]/g, '').replace(/ (\d+)$/, '$1').replace(/ /g, '-');
/** o : { nom, ip } pour un poste d'une autre salle ; sans o, un poste de la salle Big Data */
export function machine(i = 1, o) {
  const m = { i, nom: o?.nom || `POSTE-DATA${i}`, ip: o?.ip || `192.168.30.${50 + i}`, on: true, fs: {}, apps: {}, proc: {}, pid: 4120, f: {}, hdfs: null, jobs: [], n: 0, env: { sys: { Path: 'C:\\Windows\\system32;C:\\Windows;C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\', OS: 'Windows_NT', NUMBER_OF_PROCESSORS: '8' }, user: { Path: `${HOME}\\AppData\\Local\\Microsoft\\WindowsApps`, TEMP: `${HOME}\\AppData\\Local\\Temp` } } };
  for (const d of [`${HOME}\\Desktop`, DL, DOCS, `${HOME}\\AppData\\Local\\Temp`, PF, 'C:\\Windows\\System32', 'C:\\Windows\\System32\\drivers\\etc']) mkdir(m, d);
  put(m, 'C:\\Windows\\System32\\drivers\\etc\\hosts', { t: o ? '# Noms connus de ce poste seul. Les autres viennent du serveur DNS.\n127.0.0.1       localhost\n' : `# Machines de la salle Big Data\n127.0.0.1       localhost\n192.168.30.10   namenode\n${Array.from({ length: 12 }, (_, k) => `192.168.30.${11 + k}   noeud${k + 1}\n`).join('')}` });
  if (!o) put(m, `${DOCS}\\ventes.csv`, { t: VENTES }), put(m, `${DOCS}\\texte.txt`, { t: TEXTE }), put(m, `${DOCS}\\ventes.py`, { t: SCRIPT });
  session(m); return m;
}
/** Un terminal lit les variables à son ouverture : c'est pourquoi il faut le rouvrir après une modification */
export function session(m) {
  const e = { USERNAME: 'etudiant', USERPROFILE: HOME, COMPUTERNAME: m.nom, ...m.env.sys, ...m.env.user, Path: [m.env.sys.Path, m.env.user.Path].filter(Boolean).join(';') }, x = (v, n = 0) => String(v).replace(/%([^%;]+)%/g, (a, k) => { const q = Object.keys(e).find((z) => K(z) === K(k)); return q && n < 1 ? x(e[q], n + 1) : a; }).slice(0, 8000);
  m.term = { cwd: HOME, sh: 'ps', out: ['Windows PowerShell (simulation)', 'Tapez « aide » pour la liste des commandes.', ''], env: Object.fromEntries(Object.entries(e).map(([k, v]) => [k, x(v)])), h: [] };
}
export const prompt = (m) => (m.term.ask ? m.term.ask.q : m.term.sh === 'eq' ? m.term.inv : m.term.sh === 'ssh' ? `hadoop@${m.term.host}:~$ ` : m.term.sh === 'pyspark' ? '>>> ' : m.term.sh === 'cmd' ? `${m.term.cwd}>` : `PS ${m.term.cwd}> `);

// ---------------------------------------------------------------- installer
export function telecharger(m, k) { const L = LOGICIELS[k]; if (!L) return null; put(m, `${DL}\\${L.f}`, { s: L.s * Mo, dl: k }); return `${DL}\\${L.f}`; }
const ajoutPath = (m, scope, ...ds) => { const l = (m.env[scope].Path || '').split(';').filter(Boolean); for (const d of ds) if (!l.some((x) => K(x) === K(d))) l.push(d); m.env[scope].Path = l.join(';'); };
export function installer(m, k, dir, o = {}) {
  const L = LOGICIELS[k]; if (!L?.setup) return false; dir = abs(dir || L.dir); mkdir(m, dir); m.apps[k] = { dir };
  if (k.startsWith('jdk')) { const v = +k.slice(3); for (const x of ['java', 'javac', 'jps', 'keytool']) put(m, `${dir}\\bin\\${x}.exe`, { s: 52000, v }); put(m, `${dir}\\release`, { t: `JAVA_VERSION="${v === 17 ? '17.0.17' : '11.0.29'}"\nIMPLEMENTOR="Eclipse Adoptium"\n` }); if (o.path) { m.env.sys.Path = [`${dir}\\bin`, ...m.env.sys.Path.split(';').filter((x) => K(x) !== K(`${dir}\\bin`))].join(';'); } if (o.home) m.env.sys.JAVA_HOME = dir; }
  if (k === 'python') { put(m, `${dir}\\python.exe`, { s: 103000 }); put(m, `${dir}\\Scripts\\pip.exe`, { s: 108000 }); if (o.path) ajoutPath(m, 'user', dir, `${dir}\\Scripts`); }
  if (k === 'zip7') put(m, `${dir}\\7z.exe`, { s: 560000 }); return true;
}
/** Décompresse une archive. Renvoie un message d'erreur, ou null */
export function extraire(m, p, dest) {
  const e = get(m, p), k = e?.dl; if (!e) return `Fichier introuvable : ${p}`; if (!['hadoop', 'winutils', 'spark'].includes(k)) return 'Ce fichier n’est pas une archive.'; mkdir(m, dest);
  const j = (...x) => [dest.replace(/\\$/, ''), ...x].join('\\');
  if (k === 'hadoop') H.arbre((x, o) => (o ? put(m, j(`hadoop-${HV}`, x), o) : mkdir(m, j(`hadoop-${HV}`, x))));
  if (k === 'spark') { const r = `spark-${SV}-bin-hadoop3`; for (const x of ['spark-submit.cmd', 'pyspark.cmd', 'spark-shell.cmd']) put(m, j(r, 'bin', x), { s: 1900 }); put(m, j(r, 'conf', 'spark-defaults.conf.template'), { t: '# spark.master    spark://master:7077\n' }); put(m, j(r, 'jars', `spark-core_2.13-${SV}.jar`), { s: 14 * Mo }); put(m, j(r, 'README.md'), { t: '# Apache Spark\n' }); }
  if (k === 'winutils') { put(m, j('winutils', 'bin', 'winutils.exe'), { s: 112640 }); put(m, j('winutils', 'bin', 'hadoop.dll'), { s: 87040 }); }
  return null;
}

// ---------------------------------------------------------------- terminal
const inconnu = (m, c) => (m.term.sh === 'cmd' ? [E(`'${c}' n’est pas reconnu en tant que commande interne ou externe, un programme exécutable ou un fichier de commandes.`)] : [E(`${c} : Le terme «${c}» n’est pas reconnu comme nom d’applet de commande, fonction, fichier de script ou programme exécutable.`), E('Vérifiez l’orthographe du nom, ou si un chemin d’accès existe, vérifiez que le chemin d’accès est correct et réessayez.')]);
const absent = (p) => [E(`Impossible de trouver le chemin d’accès «${p}», car il n’existe pas.`)];
/** Découpe en mots. Les guillemets simples protègent, les doubles laissent passer les variables */
export function mots(m, s) {
  const out = []; let w = '', q = '', on = false; const sub = (x) => (m.term.sh === 'cmd' ? x.replace(/%([^%]+)%/g, (a, k) => ev(m, k) ?? a) : x.replace(/\$env:(\w+)|\$\{env:(\w+)\}|\$HOME|\$PWD/gi, (a, k, l) => (/^\$home/i.test(a) ? HOME : /^\$pwd/i.test(a) ? m.term.cwd : ev(m, k || l) ?? '')));
  let part = ''; const flush = (raw) => { w += raw ? part : sub(part); part = ''; };
  for (const c of s) { if (q) { if (c === q) { flush(q === "'"); q = ''; } else part += c; } else if (c === '"' || (c === "'" && m.term.sh === 'ps')) { flush(); q = c; on = true; } else if (/\s/.test(c)) { flush(); if (w || on) out.push(w); w = ''; on = false; } else part += c; }
  flush(q === "'"); if (w || on) out.push(w); return out;
}
/** Coupe sur un séparateur, hors guillemets */
function couper(s, sep) { const out = ['']; let q = ''; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (s.startsWith(sep, i)) { out.push(''); i += sep.length - 1; continue; } out[out.length - 1] += c; } return out; }
/** Cherche un programme : chemin donné, sinon dossiers du Path de ce terminal */
export function trouver(m, c) {
  const X = ['', '.exe', '.cmd', '.bat'], ok = (p) => { for (const x of X) { const e = get(m, p + x); if (e && !e.d && /\.(exe|cmd|bat|msi)$/i.test(p + x)) return vrai(m, p + x); } return null; };
  if (/[\\/]/.test(c)) return ok(abs(c, m.term.cwd)); if (m.term.sh === 'cmd') { const p = ok(`${m.term.cwd}\\${c}`); if (p) return p; } for (const d of (ev(m, 'Path') || '').split(';')) if (d.trim()) { const p = ok(abs(d) + '\\' + c); if (p) return p; } return null;
}
const nf = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), pad = (s, n) => String(s).padEnd(n), padl = (s, n) => String(s).padStart(n);
function ls(m, p) { const e = get(m, p); if (!e) return absent(p); const l = e.d ? list(m, p) : [{ ...e }]; return ['', `    Répertoire : ${vrai(m, e.d ? p : parent(p))}`, '', 'Mode                 Length Name', '----                 ------ ----', ...l.map((x) => `${x.d ? 'd-----' : '-a----'}      ${padl(x.d ? '' : taille(x), 14)} ${x.n}`), '']; }
const ALIAS = { ls: 'dir', gci: 'dir', 'get-childitem': 'dir', type: 'cat', gc: 'cat', 'get-content': 'cat', chdir: 'cd', sl: 'cd', 'set-location': 'cd', md: 'mkdir', del: 'rm', erase: 'rm', rd: 'rm', rmdir: 'rm', ri: 'rm', 'remove-item': 'rm', copy: 'cp', cpi: 'cp', 'copy-item': 'cp', xcopy: 'cp', move: 'mv', mi: 'mv', 'move-item': 'mv', ren: 'mv', rni: 'mv', 'rename-item': 'mv', clear: 'cls', 'clear-host': 'cls', write: 'echo', 'write-output': 'echo', 'write-host': 'echo', gl: 'pwd', 'get-location': 'pwd', help: 'aide', 'get-help': 'aide', man: 'aide', where: 'where.exe', 'get-command': 'where.exe', gcm: 'where.exe', iwr: 'invoke-webrequest', wget: 'invoke-webrequest', 'curl.exe': 'curl', kill: 'stop-process', taskkill: 'stop-process', 'taskkill.exe': 'stop-process', ps: 'get-process', tasklist: 'get-process', tnc: 'test-netconnection', 'ping.exe': 'ping', 'ipconfig.exe': 'ipconfig', 'tar.exe': 'tar', 'notepad.exe': 'notepad', 'get-content.exe': 'cat', 'cmd.exe': 'cmd', 'powershell.exe': 'powershell', 'netstat.exe': 'netstat' };
export const AIDE = ['Fichiers      dir, cd, mkdir, cp, mv, rm, cat, notepad <fichier>', 'Variables     $env:NOM, $env:NOM = "valeur", setx NOM "valeur"', 'Archives      tar -xzf <archive> -C <dossier>, Expand-Archive', 'Logiciels     winget search|install|list, curl -o <fichier> <adresse>', 'Réseau        ipconfig, ping, netstat -ano, Test-NetConnection <hôte> -Port <port>', 'Processus     jps, Get-Process, Stop-Process -Id <pid>', 'Java          java -version', 'Hadoop        hadoop version, hdfs namenode -format, start-dfs.cmd, start-yarn.cmd, stop-all.cmd', 'HDFS          hdfs dfs -ls | -mkdir | -put | -get | -cat | -rm | -du | -setrep, hdfs dfsadmin -report, hdfs fsck', 'YARN          yarn node -list, yarn application -list, hadoop jar <exemples.jar> wordcount <entrée> <sortie>', 'Spark         spark-submit <script.py>, pyspark', 'À distance    ssh hadoop@namenode, ssh hadoop@noeud1', 'Tabulation complète un nom, les flèches rappellent les commandes. « cmd » ouvre l’invite classique.'];
const URLS = [[/adoptium|temurin.*17|jdk-?17/i, 'jdk17'], [/jdk-?11/i, 'jdk11'], [/hadoop-3[\d.]*\.tar\.gz/i, 'hadoop'], [/winutils/i, 'winutils'], [/spark-[\w.-]*\.tgz/i, 'spark'], [/python/i, 'python']];

/** Une commande simple : renvoie ses lignes */
function un(m, line, L, entree) {
  let w = mots(m, line); if (!w.length) return []; const T = m.term; if (w[0] === '&' && T.sh === 'ps') w = w.slice(1); if (!w.length) return [];
  if (T.sh === 'ssh') return H.linux(m, w, L); const reseau = L.lan.commande?.(m, w); if (reseau) return reseau; let c = w[0], a = w.slice(1); const as = line.match(/^\s*\$env:(\w+)\s*(\+?=)\s*([\s\S]*)$/i);
  if (T.sh === 'ps' && as) { const v = couper(as[3], '+').map((x) => mots(m, x.trim()).join(' ')).join(''), k = Object.keys(T.env).find((z) => K(z) === K(as[1])) || as[1]; T.env[k] = (as[2] === '+=' ? (T.env[k] || '') + v : v).slice(0, 8000); return []; }
  if (T.sh === 'ps' && /^\s*\$env:\w+\s*$/i.test(line)) return w[0] ? [w[0]] : [];
  const net = line.match(/\[(?:System\.)?Environment\]::SetEnvironmentVariable\(\s*(["'])(.+?)\1\s*,\s*(["'])(.*?)\3\s*(?:,\s*(["'])(\w+)\5)?\s*\)/i); if (net) { const v = mots(m, `"${net[4]}"`).join(' '); if (/^(user|machine)$/i.test(net[6] || '')) reglerEnv(m, /machine/i.test(net[6]) ? 'sys' : 'user', net[2], v); else T.env[net[2]] = v; return []; }
  const k = ALIAS[K(c)] || K(c), pos = a.filter((x) => !/^[-/][a-z]/i.test(x) || /^\/[a-z]+\//i.test(x)), P = (x) => abs(x, T.cwd), has = (r) => a.some((x) => r.test(x)), val = (r) => { const i = a.findIndex((x) => r.test(x)); return i < 0 ? undefined : a[i + 1]; };
  switch (k) {
    case 'ssh': case 'ssh.exe': return H.ssh(m, a, L);
    case 'aide': return L.lan.aide || AIDE;
    case 'cls': T.out = []; return [];
    case 'echo': return [a.join(' ')];
    case 'pwd': return [T.cwd];
    case 'whoami': return [`${K(m.nom)}\\etudiant`];
    case 'hostname': return [m.nom];
    case 'cmd': T.sh = 'cmd'; return ['Invite de commandes (simulation). « exit » pour revenir à PowerShell.', ''];
    case 'powershell': T.sh = 'ps'; return [];
    case 'exit': if (T.sh === 'cmd') { T.sh = 'ps'; return []; } session(m); return [];
    case 'cd': { if (T.sh === 'cmd' && K(a[0] || '') === '/d') a.shift(); if (!a.length) { if (T.sh === 'cmd') return [T.cwd]; T.cwd = HOME; return []; } const p = P(a.join(' ')), e = get(m, p); if (!e?.d) return absent(p); T.cwd = vrai(m, p); return []; }
    case 'dir': return ls(m, pos.length ? P(pos.join(' ')) : T.cwd);
    case 'cat': { if (!pos.length) return entree || []; const p = P(pos.join(' ')), e = get(m, p); if (!e) return absent(p); if (e.d) return [E(`L’accès au chemin d’accès «${p}» est refusé.`)]; return e.t != null ? e.t.replace(/\n$/, '').split('\n') : ['(fichier binaire)']; }
    case 'mkdir': { if (!pos.length) return [E('Indiquez le nom du dossier.')]; const out = []; for (const x of pos) { const p = P(x); if (get(m, p)) out.push(E(`Un élément avec le nom spécifié ${p} existe déjà.`)); else { mkdir(m, p); if (T.sh === 'ps') out.push(`    Répertoire créé : ${p}`); } } return out; }
    case 'new-item': { const p = val(/^-path$/i) || pos.find((x) => !/^(file|directory)$/i.test(x)); if (!p) return [E('Indiquez un chemin avec -Path.')]; if (has(/^directory$/i)) mkdir(m, P(p)); else if (!get(m, P(p))) put(m, P(p), { t: '' }); return [`    Créé : ${P(p)}`]; }
    case 'rm': { if (!pos.length) return [E('Indiquez ce qu’il faut supprimer.')]; const p = P(pos.join(' ')), e = get(m, p); if (!e) return absent(p); if (p.length <= 3 || /^c:\\(windows|users)(\\etudiant)?$/i.test(p) || /^c:\\windows\\/i.test(p)) return [E(`L’accès au chemin d’accès «${p}» est refusé.`)]; if (e.d && list(m, p).length && !has(/^[-/](r|s)/i)) return [E(`Le répertoire ${p} n’est pas vide. Ajoutez -Recurse pour supprimer aussi son contenu.`)]; const u = H.occupe(m, p); if (u) return [E(`Le processus ne peut pas accéder au fichier, car il est utilisé par ${u}.`)]; del(m, p); return []; }
    case 'cp': case 'mv': {
      const [x, y] = [val(/^-path$/i) || pos[0], val(/^-destination$/i) || pos[1]]; if (!x || !y) return [E(`Il faut une source et une destination : ${c} <source> <destination>`)]; const src = P(x), st = /\\\*(\.\*)?$/.test(src), L0 = st ? list(m, src.replace(/\\\*(\.\*)?$/, '')).map((e) => vrai(m, e.p)) : [vrai(m, src)]; if (!st && !get(m, src)) return absent(src); if (!L0.length) return absent(src);
      let d = P(y); if (/ren|rni/i.test(c) && !/[\\/]/.test(y)) d = abs(y, parent(src)); for (const s of L0) { const to = get(m, d)?.d ? `${d.replace(/\\$/, '')}\\${base(s)}` : d; if (K(to) === K(s)) { if (k === 'mv' && to !== s) get(m, s).n = base(to); continue; } if (K(to).startsWith(K(s) + '\\')) return [E('La destination se trouve dans la source.')]; if (st && !get(m, d)) mkdir(m, d); if (k === 'mv') { const u = H.occupe(m, s); if (u) return [E(`Le processus ne peut pas accéder au fichier, car il est utilisé par ${u}.`)]; } if (get(m, s).d && k === 'cp' && T.sh === 'ps' && !has(/^-r/i)) { mkdir(m, to); continue; } copy(m, s, to); if (k === 'mv') del(m, s); } return [];
    }
    case 'notepad': case 'code': { if (k === 'code') return inconnu(m, c); const p = pos.length ? P(pos.join(' ')) : null; if (p && get(m, p)?.t == null && get(m, p)) return [E('Ce fichier n’est pas un texte.')]; L.open = { app: 'notes', p }; return []; }
    case 'explorer': case 'explorer.exe': case 'start': case 'start-process': case 'ii': case 'invoke-item': if (/^https?:/.test(pos[0] || '')) L.open = { app: 'web', p: pos[0] }; else L.open = { app: 'fichiers', p: pos[0] ? P(pos.join(' ')) : T.cwd }; return [];
    case 'setx': { if (pos.length < 2) return [E('ERREUR : syntaxe incorrecte. Exemple : setx HADOOP_HOME "C:\\hadoop"')]; reglerEnv(m, a.some((x) => /^[-/]m$/i.test(x)) ? 'sys' : 'user', pos[0], pos.slice(1).join(' ')); return ['', 'RÉUSSITE : la valeur spécifiée a été enregistrée.', 'Elle sera visible dans les nouveaux terminaux, pas dans celui-ci.']; }
    case 'set': if (T.sh === 'cmd' || line.includes('=')) { const q = line.match(/^\s*set\s+"?([^=]+)=(.*?)"?\s*$/i); if (q && T.sh === 'cmd') { T.env[Object.keys(T.env).find((z) => K(z) === K(q[1])) || q[1]] = mots(m, `"${q[2]}"`).join(''); return []; } if (T.sh === 'cmd') return Object.entries(T.env).map(([x, y]) => `${x}=${y}`); } return [E('Dans PowerShell, écrivez : $env:NOM = "valeur"')];
    case 'tar': { const z = a.find((x) => /\.(tar\.gz|tgz|zip|tar)$/i.test(x)); if (!z || !has(/^-?[a-z]*x/i)) return [E('Usage : tar -xzf <archive> -C <dossier>')]; const d = val(/^-C$/), D = d ? P(d) : T.cwd; if (!get(m, P(z))) return [E(`tar: Error opening archive: Failed to open '${z}'`)]; if (d && !get(m, D)?.d) return [E(`tar: could not chdir to '${d}'`)]; const r = extraire(m, P(z), D); return r ? [E('tar: ' + r)] : []; }
    case 'expand-archive': { const z = val(/^-(literal)?path$/i) || pos[0], d = val(/^-dest/i) || pos.filter((x) => x !== z)[0]; if (!z) return [E('Usage : Expand-Archive -Path <archive.zip> -DestinationPath <dossier>')]; if (!/\.zip$/i.test(z)) return [E(`Expand-Archive : ${z.match(/\.\w+$/)?.[0] || ''} n’est pas un format d’archive pris en charge. .zip est le seul format accepté. Utilisez tar.`)]; const r = extraire(m, P(z), d ? P(d) : `${T.cwd}\\${base(P(z)).replace(/\.zip$/i, '')}`); return r ? [E(r)] : []; }
    case 'invoke-webrequest': case 'curl': { const u = val(/^-uri$/i) || a.find((x) => /^https?:\/\//.test(x)); if (!u) return [E('Indiquez une adresse, par exemple https://dlcdn.apache.org/hadoop/common/…')]; const S = H.page(m, u, L.lan); if (S) return [S.ok ? `StatusCode : 200  (${S.titre})` : E('Impossible de se connecter au serveur distant')]; const x = URLS.find(([r]) => r.test(u)); if (!x) return [E('404 : introuvable. Dans cette simulation, seuls les logiciels du navigateur se téléchargent.')]; const o = val(/^-(o|outfile)$/i), L2 = LOGICIELS[x[1]]; const to = o ? P(o) : `${T.cwd}\\${L2.f}`; if (!has(/^-(o|outfile)$/i)) return [E(`Précisez où enregistrer : ${c} … -${k === 'curl' ? 'o' : 'OutFile'} ${L2.f}`)]; put(m, to, { s: L2.s * Mo, dl: x[1] }); return [`${L2.f} : ${L2.s} Mo téléchargés.`]; }
    case 'winget': return winget(m, a);
    case 'where.exe': { const p = pos[0] && trouver(m, pos[0]); return p ? [p] : [E('INFORMATION : impossible de trouver des fichiers pour le(s) modèle(s) spécifié(s).')]; }
    case 'test-path': return [get(m, P(pos.join(' '))) ? 'True' : 'False'];
    case 'ipconfig': return ['Carte Ethernet Ethernet :', `   Adresse IPv4. . . . . . . : ${m.ip}`, '   Masque de sous-réseau . . : 255.255.255.0', '   Passerelle par défaut . . : 192.168.30.1'];
    case 'ping': { const h = L.lan.hote(pos[0], m); return !pos[0] ? [E('Usage : ping <hôte>')] : !h ? [E(`La requête Ping n’a pas pu trouver l’hôte ${pos[0]}.`)] : h.up ? [`Envoi d’une requête 'ping' sur ${pos[0]} [${h.ip}] avec 32 octets de données :`, ...[1, 2, 3, 4].map(() => `Réponse de ${h.ip} : octets=32 temps<1ms TTL=64`)] : [`Envoi d’une requête 'ping' sur ${pos[0]} [${h.ip}] avec 32 octets de données :`, ...[1, 2, 3, 4].map(() => 'Délai d’attente de la demande dépassé.')]; }
    case 'test-netconnection': { const h = val(/^-computername$/i) || pos[0], p = +(val(/^-port$/i) || 0), x = L.lan.hote(h, m); return !x ? [E(`AVERTISSEMENT : la résolution de noms de ${h} a échoué.`)] : [`ComputerName     : ${h}`, `RemoteAddress    : ${x.ip}`, ...(p ? [`RemotePort       : ${p}`, `TcpTestSucceeded : ${H.ports(m, x, L.lan).includes(p) ? 'True' : 'False'}`] : [`PingSucceeded    : ${x.up ? 'True' : 'False'}`])]; }
    case 'netstat': return ['  Proto  Adresse locale         État            PID', ...H.ecoute(m).map(([p, pid]) => `  TCP    0.0.0.0:${pad(p, 15)}LISTENING       ${pid}`)];
    case 'get-process': return ['   Id  ProcessName', '   --  -----------', ' 1204  explorer', ' 3388  powershell', ...Object.entries(m.proc).map(([n, p]) => `${padl(p.pid, 5)}  java   (${n})`)];
    case 'stop-process': { const id = +(a.find((x) => /^\d+$/.test(x)) || 0), n = Object.keys(m.proc).find((x) => m.proc[x].pid === id); if (!n) return [E(`Impossible de trouver un processus avec l’identificateur ${id || '?'}.`)]; H.tuer(m, n); return []; }
  }
  // programmes trouvés sur le disque
  const p = trouver(m, c); if (!p) { const ici = T.sh === 'ps' && !/[\\/]/.test(c) && ['.exe', '.cmd', ''].some((x) => get(m, `${T.cwd}\\${c}${x}`) && !get(m, `${T.cwd}\\${c}${x}`).d); return [...inconnu(m, c), ...(ici ? [`Suggestion : la commande ${c} existe dans le dossier courant. PowerShell ne l’exécute pas sans son chemin. Tapez plutôt « .\\${c} ».`] : [])]; }
  const b = K(base(p)).replace(/\.(exe|cmd|bat)$/, ''), e = get(m, p);
  if (e.dl) { L.open = { app: 'setup', p: e.dl }; return []; }
  if (b === 'java') return has(/^-?-version$/) ? (e.v === 17 ? ['openjdk version "17.0.17" 2025-10-21', 'OpenJDK Runtime Environment Temurin-17.0.17+10 (build 17.0.17+10)', 'OpenJDK 64-Bit Server VM Temurin-17.0.17+10 (build 17.0.17+10, mixed mode, sharing)'] : ['openjdk version "11.0.29" 2025-10-21', 'OpenJDK Runtime Environment Temurin-11.0.29+7 (build 11.0.29+7)', 'OpenJDK 64-Bit Server VM Temurin-11.0.29+7 (build 11.0.29+7, mixed mode)']) : ['Usage : java -version'];
  if (b === 'javac') return [`javac ${e.v === 17 ? '17.0.17' : '11.0.29'}`];
  if (b === 'jps') return [...Object.entries(m.proc).map(([n, x]) => `${x.pid} ${n}`), `${m.pid + 7} Jps`];
  if (b === 'python') return !a.length || has(/^-(v|-version)/i) ? ['Python 3.12.10'] : H.python(m, P(a[0]), L);
  if (b === 'pip') return has(/^list$/) ? ['Package    Version', '---------- -------', 'pip        25.0.1', ...(m.apps.pyspark ? [`pyspark    ${SV}`] : [])] : has(/^install$/) ? (has(/^pyspark/) ? ((m.apps.pyspark = {}), [`Collecting pyspark`, `Successfully installed py4j-0.10.9.9 pyspark-${SV}`]) : [E(`ERROR: No matching distribution found for ${pos[1] || '?'} (simulation : seul pyspark est disponible)`)]) : ['Usage : pip install <paquet>'];
  if (b === '7z') { const z = a.find((x) => /\.(tar\.gz|tgz|zip)$/i.test(x)), o = a.find((x) => /^-o/.test(x)); if (!z || !/^[xe]$/.test(a[0])) return [E('Usage : 7z x <archive> -o<dossier>')]; const r = extraire(m, P(z), o ? P(o.slice(2)) : T.cwd); return [r ? E(r) : 'Everything is Ok']; }
  return H.lancer(m, b, a, p, L) || inconnu(m, c);
}
function winget(m, a) {
  const op = a[0], ids = Object.entries(LOGICIELS).filter(([, x]) => x.winget), row = ([, x]) => `${pad(x.setup, 26)} ${x.winget}`; if (op === 'list') return ['Nom                        ID', '-'.repeat(60), ...ids.filter(([k]) => m.apps[k]).map(row)];
  const q = a.slice(1).filter((x) => !x.startsWith('-') && x !== 'winget').join(' '), hit = ids.filter(([, x]) => K(x.winget + x.setup).includes(K(q || '?')));
  if (op === 'search') return hit.length ? ['Nom                        ID', '-'.repeat(60), ...hit.map(row)] : ['Aucun package ne correspond aux critères de saisie.'];
  if (op !== 'install') return ['Usage : winget search <nom> | winget install <ID> | winget list']; if (!hit.length) return [E('Aucun package ne correspond aux critères de saisie.'), ...(/hadoop|spark/i.test(q) ? ['Hadoop et Spark ne sont pas dans winget : téléchargez l’archive depuis le site d’Apache.'] : [])]; if (hit.length > 1) return [E('Plusieurs packages correspondent. Précisez l’ID :'), ...hit.map(row)];
  const [k, x] = hit[0]; installer(m, k, null, { path: true }); return [`Trouvé ${x.setup} [${x.winget}]`, `Téléchargement en cours : ${x.s} Mo`, 'Le code de hachage de l’installation a été vérifié avec succès', 'Démarrage du package d’installation... Merci de patienter.', 'Installation réussie', 'Rouvrez le terminal pour prendre en compte le nouveau Path.'];
}
export function reglerEnv(m, scope, k, v) { const E0 = m.env[scope], q = Object.keys(E0).find((x) => K(x) === K(k)); if (v == null || v === '') { if (q && K(q) !== 'path') delete E0[q]; } else E0[q || k] = String(v).slice(0, 2000); }

/** Une ligne tapée : séparateurs, tubes et redirections */
export function executer(m, line, lan) {
  const T = m.term, L = { lan }; T.out.push(prompt(m) + line); if (line.trim()) T.h = [...T.h.filter((x) => x !== line), line].slice(-40); const out = [];
  if (T.ask) { const q = T.ask; T.ask = null; T.out.push(...H.reponse(m, q, line.trim(), L)); return L; }
  if (T.sh === 'eq') { T.out.push(...lan.equipement(m, line)); if (T.out.length > 500) T.out = T.out.slice(-500); return L; }
  if (T.sh === 'pyspark') { T.out.push(...H.shell(m, line, L)); return L; }
  if (T.sh === 'ps' && couper(line, '&&').length > 1) out.push(E('Le jeton « && » n’est pas un séparateur d’instruction valide dans cette version. Utilisez « ; ».'));
  else for (const part of (T.sh === 'ssh' ? couper(line, ';').flatMap((x) => couper(x, '&&')) : couper(line, T.sh === 'ps' ? ';' : '&&'))) {
    let [cmd, ...f] = couper(part, '|'), r = null; const rd = cmd.match(/^((?:[^"'>]|"[^"]*"|'[^']*')*?)(>>?)\s*([^>]+)$/); if (rd) cmd = rd[1]; r = un(m, cmd, L); const vide = !T.out.length;
    for (const x of f) { const w = mots(m, x), k = K(w[0] || ''), i = w.slice(1).filter((y) => !/^[-/]/.test(y)); if (/^(findstr|select-string|sls|find)$/.test(k)) r = r.filter((l) => i.some((y) => K(l).includes(K(y)))); else if (/^(select|select-object|more|sort|sort-object|out-string|out-host|measure|measure-object)$/.test(k)) { const n = +(i.at(-1) || 0); if (/^select/.test(k) && n) r = w.some((y) => /^-l/i.test(y)) ? r.slice(-n) : r.slice(0, n); else if (/^sort/.test(k)) r = [...r].sort(); else if (/^measure/.test(k)) r = [`Count : ${r.length}`]; } else r = inconnu(m, w[0] || '|'); }
    if (rd) { const p = abs(mots(m, rd[3]).join(' '), T.cwd), old = rd[2] === '>>' ? get(m, p)?.t || '' : ''; put(m, p, { t: old + r.filter((l) => l[0] !== '\x01').join('\n') + '\n' }); r = r.filter((l) => l[0] === '\x01'); } if (vide) out.length = 0; out.push(...r);
  }
  T.out.push(...out.map((l) => (l.length > 3000 ? l.slice(0, 3000) + '…' : l))); if (T.out.length > 500) T.out = T.out.slice(-500); return L;
}
/** Touche Tab : dernier mot complété par un fichier ou une commande */
export function completer(m, line) {
  if (m.term.sh === 'eq') return line;
  const w = line.match(/(?:^|\s)("[^"]*|\S*)$/)?.[1] ?? '', raw = w.replace(/^"/, ''), i = Math.max(raw.lastIndexOf('\\'), raw.lastIndexOf('/')), d = i >= 0 ? raw.slice(0, i + 1) : '', q = K(raw.slice(i + 1)), D = abs(d || '.', m.term.cwd); let hit = get(m, D)?.d ? list(m, D).filter((e) => K(e.n).startsWith(q)).map((e) => e.n) : [];
  if (!hit.length && !d && line.trim() === w) for (const x of (ev(m, 'Path') || '').split(';')) if (x && get(m, abs(x))?.d) hit.push(...list(m, abs(x)).filter((e) => !e.d && K(e.n).startsWith(q)).map((e) => e.n)); if (!hit.length) return line; const n = d + hit[0], s = /\s/.test(n) ? `"${n}"` : n; return line.slice(0, line.length - w.length) + s;
}

// ---------------------------------------------------------------- gestes
/** a.op : le geste ; lan : ce que le poste voit du cluster de la salle */
export function reduce(m, a, lan) {
  const P = (p) => abs(String(p ?? '').slice(0, 260)), N = m.nom, no = (msg) => ({ msg, kind: 'warn' });
  if (a.op === 'power') { m.on = !m.on; if (!m.on) for (const n of Object.keys(m.proc)) H.tuer(m, n); else session(m); return { log: `${m.on ? 'allume' : 'éteint'} ${N}.`, fx: m.on ? 'on' : 'off' }; } if (!m.on) return;
  switch (a.op) {
    case 'cmd': { const l = String(a.c ?? '').replace(/[\r\n]+/g, ' ').slice(0, 1000), L = executer(m, l, lan); return { open: L.open, term: true, ...(l.trim() ? { log: `lance « ${l.trim().slice(0, 60)} » sur ${N}.` } : {}) }; }
    case 'term': session(m); return { term: true };
    case 'dl': { const p = telecharger(m, a.k); return p ? { log: `télécharge ${LOGICIELS[a.k].nom} sur ${N}.` } : undefined; }
    case 'setup': { if (!get(m, `${DL}\\${LOGICIELS[a.k]?.f}`) && !Object.values(m.fs).some((e) => e.dl === a.k)) return; return installer(m, a.k, a.dir && P(a.dir), a.o && typeof a.o === 'object' ? a.o : {}) ? { log: `installe ${LOGICIELS[a.k].setup} sur ${N}.`, fx: 'ok' } : undefined; }
    case 'extract': { const r = extraire(m, P(a.p), P(a.d)); return r ? no(r) : { log: `décompresse ${base(P(a.p))} sur ${N}.` }; }
    case 'save': { const p = P(a.p), e = get(m, p); if (e?.d || typeof a.x !== 'string' || p.length <= 3) return; put(m, p, { t: a.x.replace(/\r/g, '').slice(0, 5600) }); return { log: `enregistre ${base(p)} sur ${N}.`, fx: 'tap' }; }
    case 'mkdir': { let p = P(a.p), k = 2; while (get(m, p)) p = `${P(a.p)} (${k++})`; mkdir(m, p); return {}; }
    case 'del': { const p = P(a.p), u = H.occupe(m, p); if (!get(m, p) || p.length <= 3 || /^c:\\(windows|users|program files)$/i.test(p) || /^c:\\windows\\/i.test(p) || /^c:\\users\\etudiant$/i.test(p)) return no('Windows protège ce dossier.'); if (u) return no(`Impossible : utilisé par ${u}.`); del(m, p); return { log: `supprime ${base(p)} sur ${N}.` }; }
    case 'move': case 'copy': { const x = P(a.p), d = P(a.d); if (!get(m, x) || K(d) === K(x) || K(d).startsWith(K(x) + '\\')) return; if (get(m, d) && a.op === 'move') return no('Ce nom existe déjà.'); if (a.op === 'move') { const u = H.occupe(m, x); if (u) return no(`Impossible : utilisé par ${u}.`); } const v = vrai(m, x); copy(m, v, d); if (a.op === 'move') del(m, x); return {}; }
    case 'env': if (!['sys', 'user'].includes(a.s) || !/^[\w().]{1,60}$/.test(a.k || '')) return no('Nom de variable incorrect.'); reglerEnv(m, a.s, a.k, a.v); return { log: `${a.v ? 'règle' : 'supprime'} la variable ${a.k} sur ${N}.`, fx: 'tap' };
    case 'kill': if (!Object.hasOwn(m.proc, a.k)) return; H.tuer(m, a.k); return { log: `arrête ${a.k} sur ${N}.`, fx: 'off' };
  }
}
export { nf };
