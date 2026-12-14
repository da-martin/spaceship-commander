# APK de Android (Capacitor)

Para quien quiera usar la app en un Android sin navegador. El APK es una
envoltura de Capacitor que abre la web desplegada en el WebView del sistema:

- `capacitor.config.json` → `server.url` apunta al Worker en producción.
  La API (`/api/*`) y la cookie de sesión funcionan igual que en la web porque
  todo ocurre en el mismo origen.
- Cada merge a `main` actualiza también la app: no hace falta regenerar el APK.
  Solo hay que regenerarlo si cambian la URL, el nombre, los iconos o los
  plugins nativos (como el de los avisos, en diciembre de 2026).

## Requisitos (una sola vez, macOS)

```bash
brew install openjdk@21 && brew install --cask android-commandlinetools
```

Acepta las licencias del Android SDK (te las enseña una a una):

```bash
sdkmanager --licenses
```

`android/local.properties` (no versionado) debe contener:

```
sdk.dir=/opt/homebrew/share/android-commandlinetools
```

## Firebase (avisos de la alianza)

El WebView no tiene Web Push: el APK recibe los avisos del chat de la alianza
por Firebase Cloud Messaging (docs/plan-notificaciones.md, fase 2). Una sola vez:

1. En la [consola de Firebase](https://console.firebase.google.com), crea un
   proyecto (sin Google Analytics, no hace falta).
2. Añade una app **Android** con el paquete `com.spaceshipcommander.app`.
   Descarga `google-services.json` y déjalo en `android/app/` (está en
   `.gitignore`: no se sube al repo).
3. Configuración del proyecto › Cuentas de servicio › **Generar nueva clave
   privada**. Es el secret `FCM_SERVICE_ACCOUNT` del Worker (ver
   docs/despliegue.md). Guárdala en tu gestor de contraseñas y borra el archivo.

`npm run apk` se niega a generar el APK sin `google-services.json`: saldría un
APK que no recibe avisos.

## Generar el APK

```bash
npm run apk
```

Deja `spaceship-commander.apk` en la raíz del repo (ignorado por git). Es un
APK de debug: se instala pasándolo al teléfono (WhatsApp, Drive…) y activando
«Instalar apps de origen desconocido».

## Iconos

Los iconos de `android/app/src/main/res/mipmap-*` y las pantallas de carga
`drawable*/splash.png` salen de `public/icons/`. Si cambian los iconos de la
PWA, hay que regenerarlos.
