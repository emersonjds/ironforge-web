let lockCount = 0;

// Contador compartilhado: modal e drawer podem estar abertos ao mesmo tempo, e
// o último a fechar é quem devolve a rolagem ao body.
export function lockBodyScroll(): () => void {
  lockCount += 1;
  document.body.style.overflow = "hidden";

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount -= 1;
    if (lockCount === 0) document.body.style.overflow = "";
  };
}
