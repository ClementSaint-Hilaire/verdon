/* =========================================================
   Composant « Candidature » — formulaire form[data-apply-form] (page Careers, section Spontaneous application ;
   aussi la page Spontaneous application). Styles : css/careers.css (.crform, .crfile) et css/contact.css (.ctform, .ctfield).
   - Pièces jointes [data-file] : le champ fichier, transparent, couvre tout le cadre (clic et glisser-déposer) ;
     le nom et le poids du fichier choisi s'affichent dans [data-file-value], [data-file-clear] (REMOVE) le retire.
     Formats acceptés : PDF, DOC, DOCX ; poids maximal : data-max-mb sur le formulaire (5 Mo par défaut).
     Fichier refusé : motif affiché dans le cadre (pastille ambre) et champ invalide (setCustomValidity) :
     la validation native du navigateur bloque l'envoi, comme pour les champs requis.
   - Envoi : tant qu'aucun service n'est branché (attribut action du <form>), la messagerie du visiteur s'ouvre
     avec un e-mail prérempli adressé à data-mailto. Un lien mailto ne peut pas joindre de fichier : l'e-mail liste
     les pièces choisies et le message de statut rappelle de les joindre. Avec un action (le <form> a déjà
     method="post" et enctype="multipart/form-data"), envoi classique, fichiers compris.
   Aucune apparition ni délai ici : ils restent à la page (data-reveal, --d).
   ========================================================= */
(() => {
  'use strict';
  const FORMATS = /\.(pdf|docx?)$/i;
  const MB = 1024 * 1024;
  const weight = (bytes) => (bytes < MB ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / MB).toFixed(1)} MB`);

  document.querySelectorAll('[data-apply-form]').forEach((form) => {
    const maxMb = parseFloat(form.dataset.maxMb) || 5;
    const status = form.querySelector('[data-apply-status]');
    // libellé d'un champ fichier, sans l'astérisque (« CV », « Cover letter (optional) »)
    const labelOf = (input) => {
      const el = document.getElementById(input.getAttribute('aria-labelledby') || '');
      return (el ? el.textContent : input.name).replace(/\s*\*\s*$/, '').trim();
    };

    /* ---------- Pièces jointes ---------- */
    const files = Array.from(form.querySelectorAll('[data-file]')).map((box) => {
      const input = box.querySelector('input[type="file"]');
      const value = box.querySelector('[data-file-value]');
      const clear = box.querySelector('[data-file-clear]');
      const empty = value.textContent;
      const update = () => {
        const file = input.files && input.files[0];
        let error = '';
        if (file && !FORMATS.test(file.name)) error = 'Please choose a PDF, DOC or DOCX file';
        else if (file && file.size > maxMb * MB) error = `File over ${maxMb} MB (${weight(file.size)})`;
        input.setCustomValidity(error);
        box.classList.toggle('is-filled', Boolean(file) && !error);
        box.classList.toggle('is-invalid', Boolean(error));
        value.textContent = error || (file ? `${file.name} · ${weight(file.size)}` : empty);
        value.title = file ? file.name : '';
        if (clear) clear.hidden = !file;
      };
      input.addEventListener('change', update);
      if (clear) clear.addEventListener('click', () => { input.value = ''; update(); input.focus(); });
      // survol pendant un glisser-déposer (le dépôt lui-même est géré par le champ fichier)
      ['dragenter', 'dragover'].forEach((t) => input.addEventListener(t, () => box.classList.add('is-over')));
      ['dragleave', 'drop'].forEach((t) => input.addEventListener(t, () => box.classList.remove('is-over')));
      update();   // fichier restauré par le navigateur (retour arrière)
      return input;
    });

    /* ---------- Envoi ---------- */
    form.addEventListener('submit', (e) => {
      if (form.getAttribute('action')) return;
      e.preventDefault();
      const data = new FormData(form);
      const get = (k) => String(data.get(k) || '').trim();
      const attached = files.filter((input) => input.files && input.files[0]).map((input) => `${labelOf(input)}: ${input.files[0].name}`);
      const subject = `Spontaneous application — ${get('name')} ${get('surname')}`.trim();
      const body = [
        `Surname: ${get('surname')}`,
        `Name: ${get('name')}`,
        `Phone: ${get('phone') || '-'}`,
        `Email: ${get('email')}`,
        '',
        get('message'),
        ...(attached.length ? ['', 'Documents to attach to this email:', ...attached] : []),
      ].join('\r\n');
      location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (status) status.textContent = 'Your email app opens with your application: attach your documents before sending.';
    });
  });
})();
