/**
 * confirm-dialog.js — Diálogo de confirmación propio (UX-EDIT-1)
 *
 * Sustituye a confirm() donde importa el idioma de los botones: en Android,
 * Capacitor muestra los del confirm() nativo en inglés.
 * Reutiliza los estilos del modal de contraseña (.dpm-pass-*).
 */

/**
 * @param {{ mensaje: string, aceptar: string, cancelar: string }} textos
 * @returns {Promise<boolean>} true solo si el usuario pulsa el botón de aceptar
 */
export function confirmarDialogo({ mensaje, aceptar, cancelar }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div')
    overlay.className = 'dpm-pass-overlay'
    overlay.innerHTML = `
      <div class="dpm-pass-modal" role="alertdialog" aria-modal="true" aria-describedby="dpm-confirm-msg">
        <p class="dpm-pass-modal__titulo" id="dpm-confirm-msg"></p>
        <div class="dpm-pass-modal__acciones">
          <button type="button" class="btn btn--pequeño btn--secundario" id="dpm-confirm-cancelar"></button>
          <button type="button" class="btn btn--pequeño btn--primario"   id="dpm-confirm-ok"></button>
        </div>
      </div>`

    // Los textos entran por textContent: el mensaje lleva el nombre de la credencial
    const btnCancelar = overlay.querySelector('#dpm-confirm-cancelar')
    const btnOk       = overlay.querySelector('#dpm-confirm-ok')
    overlay.querySelector('#dpm-confirm-msg').textContent = mensaje
    btnCancelar.textContent = cancelar
    btnOk.textContent       = aceptar

    const cerrar = (respuesta) => {
      window.removeEventListener('hashchange', alNavegar)
      document.removeEventListener('keydown', alPulsarTecla)
      overlay.remove()
      resolve(respuesta)
    }
    // Atrás o auto-bloqueo cambian de vista: el diálogo se cierra sin confirmar
    const alNavegar = () => cerrar(false)
    window.addEventListener('hashchange', alNavegar)
    // En document: Escape cierra aunque el foco haya salido del diálogo (clic en el fondo)
    const alPulsarTecla = (e) => { if (e.key === 'Escape') cerrar(false) }
    document.addEventListener('keydown', alPulsarTecla)

    btnCancelar.addEventListener('click', () => cerrar(false))
    btnOk.addEventListener('click', () => cerrar(true))

    document.body.appendChild(overlay)
    // El foco empieza en Cancelar: un Enter repetido no confirma
    btnCancelar.focus()
  })
}
