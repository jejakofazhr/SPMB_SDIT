import { enhance, type SubmitFunction } from '$app/forms';

export function pendingForm(form: HTMLFormElement, submit?: SubmitFunction) {
  const connectionError = document.createElement('p');
  connectionError.setAttribute('role', 'alert');
  connectionError.className = 'text-sm font-medium text-destructive';
  connectionError.textContent = 'Permintaan belum dapat diselesaikan. Periksa koneksi dan coba lagi.';

  return enhance(form, async (submission) => {
    if (form.hasAttribute('data-submitting')) {
      submission.cancel();
      return;
    }

    connectionError.remove();
    form.setAttribute('data-submitting', '');
    const buttons = Array.from(form.querySelectorAll<HTMLButtonElement>('button[data-pending-button]:enabled'));
    const submitter = buttons.find((button) => button === submission.submitter) ?? buttons[0];
    submitter?.setAttribute('data-show-pending', '');
    for (const button of buttons) button.disabled = true;

    function release() {
      form.removeAttribute('data-submitting');
      submitter?.removeAttribute('data-show-pending');
      for (const button of buttons) button.disabled = false;
    }

    let callback;
    try {
      callback = await submit?.({
        ...submission,
        cancel: () => {
          submission.cancel();
          release();
        }
      });
    } catch (error) {
      release();
      throw error;
    }

    return async (result) => {
      try {
        if (result.result.type === 'error' && result.result.status === undefined) form.append(connectionError);
        else if (callback) await callback(result);
        else await result.update();
      } finally {
        release();
      }
    };
  });
}
