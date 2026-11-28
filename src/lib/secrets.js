/**
 * Secretos de los usuarios cifrados en D1: las URL privadas de los calendarios
 * y la clave de TaskHero. A diferencia de la contraseña, hay que poder leerlos
 * (el Worker los usa para llamar a Google o a TaskHero), así que no van con un
 * hash sino con AES-GCM y una clave del Worker (el secret SECRETS_KEY).
 *
 * CPU: AES-GCM sobre unos cientos de bytes son microsegundos. Lo caro de las
 * contraseñas es PBKDF2, que es lento a propósito; aquí no se deriva nada: la
 * clave ya son 32 bytes aleatorios y solo se importa (una vez por instancia).
 *
 * Formato guardado: aes1$<iv b64url>$<cifrado b64url>. Lo que no empieza por
 * «aes1$» es de antes y está en claro: se lee igual y quien lo lee lo vuelve a
 * guardar cifrado (`stale`), como el rehash de las contraseñas al entrar.
 *
 * Sin SECRETS_KEY (en local, sin .dev.vars) se guarda en claro, como antes.
 * Perder la clave obliga a volver a conectar los calendarios y TaskHero.
 */

const PREFIX = 'aes1$';
const enc = new TextEncoder(), dec = new TextDecoder();

const b64url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// La clave importada se guarda por instancia: importarla en cada petición
// también sería barato, pero así ni eso.
let cached = { raw: null, key: null };
async function keyOf(env) {
  const raw = env.SECRETS_KEY;
  if (!raw) return null;
  if (cached.raw !== raw) {
    const bytes = unb64(String(raw).trim());
    if (bytes.length !== 32) throw new Error('SECRETS_KEY debe ser de 32 bytes en base64');
    cached = { raw, key: await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']) };
  }
  return cached.key;
}

export const isSealed = (stored) => String(stored).startsWith(PREFIX);

// El texto listo para guardar: cifrado si hay clave, tal cual si no.
export async function seal(env, plain) {
  const key = await keyOf(env);
  if (!key) return plain;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain)));
  return `${PREFIX}${b64url(iv)}$${b64url(ct)}`;
}

// { value, stale }: `stale` avisa de que estaba en claro y hay clave para
// cifrarlo. Si está cifrado y no hay clave (o es otra), lanza un error.
export async function open(env, stored) {
  const key = await keyOf(env);
  if (!isSealed(stored)) return { value: stored, stale: !!key };
  if (!key) throw new Error('secrets: falta SECRETS_KEY');
  const [iv, ct] = stored.slice(PREFIX.length).split('$');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct));
  return { value: dec.decode(plain), stale: false };
}
