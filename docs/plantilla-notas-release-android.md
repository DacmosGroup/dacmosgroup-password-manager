# Plantilla — notas de una GitHub Release de Android

Base para las notas de cada Release con APK (la de `v0.6.1` sigue esta estructura). Se copia, se completan los
`<…>` y se borran estas dos líneas de instrucciones. La sección "Verificación del APK" va siempre, igual en todas.

---

<Una línea: qué es esta versión.>

## Novedades

- <cambio visible para el usuario>

## Antes de instalar, ten en cuenta

- **Tu backup es tarea tuya.** Tus contraseñas viven solo en tu teléfono y nadie más puede leerlas, ni siquiera
  nosotros. Guarda un backup cifrado (Ajustes → Exportar backup) en Drive o en tu computadora.
- <otras advertencias de esta versión>

## Verificación del APK

| | |
|---|---|
| Paquete | `co.dacmosgroup.dpm` · versionCode <N> · versionName <X.Y.Z> |
| SHA-256 del archivo | `<sha256 del APK>` |
| SHA-256 del certificado de firma | `B9:3E:FD:CB:9F:C0:3D:59:1A:84:50:D2:65:03:7C:1F:78:23:6A:BB:5C:84:BE:67:58:F0:50:CE:F0:1C:E3:FC` |

**Firma oficial de Dacmos Password Manager (Android).** Las instalaciones desde Google Play se verifican solas. Si
instalas el APK desde GitHub, puedes comprobarlo con `apksigner verify --print-certs dpm.apk`: la línea "SHA-256
digest" tiene que coincidir exactamente. `apksigner` la muestra en minúsculas y sin los dos puntos:
`b93efdcb9fc03d591a8450d265037c1f78236abb5c84be6758f050cef01ce3fc`. Si no coincide, no lo instales y avísanos a
info@dacmosgroup.co.

---

**PWA:** [dpm.dacmosgroup.co](https://dpm.dacmosgroup.co) (<versión>) · **Extensión de Chrome:** <versión> en Chrome
Web Store · Código abierto (MIT)
