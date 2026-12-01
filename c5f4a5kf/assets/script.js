// ===== Dati evento (da aggiornare con quelli reali) =====
const EVENT = {
  title: "Matrimonio Noemi & Luca",
  start: new Date("2027-09-17T11:00:00+02:00"),
  end: new Date("2027-09-17T23:00:00+02:00"),
  location: "Chiesa di San Giuseppe, Via Largo Isonzo 49, Monfalcone (GO)",
};

// ===== Link del Foglio Google (Apps Script → Distribuisci → URL app web) =====
const RSVP_URL = "https://script.google.com/macros/s/AKfycbws2HloVqnYOffxMwAgXOd2fX14nct3j8dw61OsraYmrST8HlinZZJKQwedeQ3b-qd3vw/exec";

// Nav: sfondo allo scroll + menu mobile
const nav = document.getElementById("nav");
const toggle = document.getElementById("navToggle");
const links = document.getElementById("navLinks");
const heroScroll = document.querySelector(".hero__scroll");
window.addEventListener("scroll", () => {
  nav.classList.toggle("scrolled", window.scrollY > 40);
  if (heroScroll) heroScroll.classList.toggle("is-hidden", window.scrollY > 20); // la mano sparisce appena si scorre
}, { passive: true });
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
});
links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  links.classList.remove("open");
  toggle.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
}));

// Countdown
const pad = n => String(n).padStart(2, "0");
function tick() {
  const diff = Math.max(0, EVENT.start - Date.now());
  const d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24,
        m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
  document.getElementById("cd-d").textContent = d;
  document.getElementById("cd-h").textContent = pad(h);
  document.getElementById("cd-m").textContent = pad(m);
  document.getElementById("cd-s").textContent = pad(s);
}
tick(); setInterval(tick, 1000);

// Animazioni in entrata
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

// Aggiungi al calendario (file .ics, funziona su iPhone, Android e PC)
document.getElementById("addToCalendar").addEventListener("click", e => {
  e.preventDefault();
  const f = d => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//4okks//Wedding//IT", "BEGIN:VEVENT",
    `UID:${f(EVENT.start)}@4okks.com`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(EVENT.start)}`, `DTEND:${f(EVENT.end)}`,
    `SUMMARY:${EVENT.title}`, `LOCATION:${EVENT.location.replace(/,/g, "\\,")}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "matrimonio.ics" });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Copia IBAN
document.getElementById("copyIban").addEventListener("click", async e => {
  const iban = document.getElementById("iban").textContent.replace(/\s/g, "");
  try { await navigator.clipboard.writeText(iban); e.target.textContent = "Copiato ✓"; }
  catch { e.target.textContent = iban; }
  setTimeout(() => (e.target.textContent = "Copia IBAN"), 2500);
});

// RSVP → Foglio Google
// Passi: Parteciperai? (Sì/No) → Quante persone? → un campo nome e una nota per ogni persona.
// La tendina "La nota riguarda:" mostra la nota della persona scelta; le altre restano in memoria.
const form = document.getElementById("rsvpForm");
const stepPersone = document.getElementById("stepPersone");
const stepDettagli = document.getElementById("stepDettagli");
const ospiti = document.getElementById("ospiti");
const nomiBox = document.getElementById("nomi");
const noteBox = document.getElementById("noteBox");
const noteLabel = document.getElementById("noteLabel");
const notaPerBox = document.getElementById("notaPerBox");
const notaPer = document.getElementById("notaPer");

const nomiInput = () => [...nomiBox.querySelectorAll("input")];
const noteInput = () => [...noteBox.querySelectorAll("textarea")];

function presenzaSi() {
  const r = form.querySelector("input[name=presenza]:checked");
  return r && r.value === "Sì";
}

// Mostra solo la nota della persona scelta
function mostraNota() {
  const scelta = parseInt(notaPer.value, 10) || 0;
  noteInput().forEach((t, i) => (t.hidden = i !== scelta));
  noteLabel.htmlFor = `nota${scelta + 1}`;
}

// Tendina con i nomi inseriti (✎ = nota già scritta); visibile solo se le persone sono più di una
function aggiornaNotaPer() {
  const nomi = nomiInput(), note = noteInput();
  const scelto = notaPer.value;
  notaPer.innerHTML = "";
  nomi.forEach((inp, i) => {
    const nome = inp.value.trim() || `Persona ${i + 1}`;
    const conNota = note[i] && note[i].value.trim() ? "  ✎" : "";
    notaPer.add(new Option(nome + conNota, String(i)));
  });
  notaPer.value = scelto && +scelto < nomi.length ? scelto : "0";
  notaPerBox.hidden = nomi.length < 2;
  mostraNota();
}

form.querySelectorAll("input[name=presenza]").forEach(r => r.addEventListener("change", () => {
  stepPersone.hidden = false;
  noteLabel.textContent = presenzaSi() ? "Intolleranze, allergie o un messaggio per noi" : "Note:";
}));

ospiti.addEventListener("change", () => {
  const n = parseInt(ospiti.value, 10) || 0;
  const vecchiNomi = nomiInput().map(i => i.value);
  const vecchieNote = noteInput().map(t => t.value);
  nomiBox.innerHTML = "";
  noteBox.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const div = document.createElement("div");
    div.className = "field";
    const label = document.createElement("label");
    label.htmlFor = `nome${i + 1}`;
    label.textContent = n === 1 ? "Nome e cognome" : `Persona ${i + 1} · Nome e cognome`;
    const input = document.createElement("input");
    Object.assign(input, { id: `nome${i + 1}`, type: "text", required: true, value: vecchiNomi[i] || "" });
    input.autocomplete = i === 0 ? "name" : "off";
    div.append(label, input);
    nomiBox.append(div);

    const nota = document.createElement("textarea");
    Object.assign(nota, { id: `nota${i + 1}`, rows: 3, value: vecchieNote[i] || "" });
    noteBox.append(nota);
  }
  aggiornaNotaPer();
  stepDettagli.hidden = n === 0;
});

nomiBox.addEventListener("input", aggiornaNotaPer);
noteBox.addEventListener("change", aggiornaNotaPer); // aggiorna il segno ✎ quando si esce dalla nota
notaPer.addEventListener("change", mostraNota);

// Invia una riga al foglio e aspetta che Google confermi di averla scritta ({"ok":true}).
// Riprova da solo fino a 3 volte; se la conferma non arriva lancia un errore.
async function inviaRiga(dati) {
  let ultimoErrore;
  for (let tentativo = 1; tentativo <= 3; tentativo++) {
    try {
      const r = await fetch(RSVP_URL, { method: "POST", body: dati });
      const risposta = await r.json();
      if (risposta && risposta.ok === true) return;
      ultimoErrore = new Error("Risposta non valida dal foglio");
    } catch (err) {
      ultimoErrore = err;
    }
    if (tentativo < 3) await new Promise(ok => setTimeout(ok, 1500 * tentativo));
  }
  throw ultimoErrore;
}

// Riquadro d'errore ben visibile: l'ospite deve capire che la conferma NON è arrivata
function mostraErrore(msg, salvati, mancanti) {
  msg.classList.remove("loading");
  msg.classList.add("error");
  msg.setAttribute("role", "alert");
  msg.textContent = "";
  const titolo = document.createElement("strong");
  titolo.textContent = "⚠️ Attenzione: la conferma non è stata registrata";
  const righeTesto = [];
  if (salvati.length) righeTesto.push(`Registrati correttamente: ${salvati.join(", ")}.`);
  if (salvati.length) righeTesto.push(`NON registrati: ${mancanti.join(", ")}.`);
  righeTesto.push("Controlla la connessione e premi di nuovo «Invia conferma».");
  righeTesto.push("Se il problema continua, scrivi a Noemi (338 429 1320) o a Luca (366 191 1002).");
  msg.append(titolo, ...righeTesto.map(t => Object.assign(document.createElement("span"), { textContent: t })));
  msg.scrollIntoView({ behavior: "smooth", block: "center" });
}

// Rotellina di caricamento mentre si aspetta la conferma del Foglio Google
function mostraCaricamento(msg) {
  msg.classList.remove("error");
  msg.classList.add("loading");
  msg.setAttribute("role", "status");
  msg.textContent = "";
  const rotella = document.createElement("span");
  rotella.className = "spinner";
  rotella.setAttribute("aria-hidden", "true");
  const testo = document.createElement("span");
  testo.textContent = "Invio in corso, attendi qualche secondo…";
  msg.append(rotella, testo);
}

// Righe già registrate: se l'utente ripreme "Invia" dopo un errore, non le reinvio due volte
const righeSalvate = new Set();

form.addEventListener("submit", async e => {
  e.preventDefault();
  const msg = document.getElementById("rsvpMsg");
  const btn = form.querySelector("button[type=submit]");
  msg.classList.remove("error");
  msg.textContent = "";

  if (!RSVP_URL) {
    msg.classList.add("error");
    msg.textContent = "Il modulo non è ancora attivo: per ora contatta direttamente gli sposi.";
    return;
  }

  const nomi = nomiInput().map(i => i.value.trim());
  const note = noteInput().map(t => t.value.trim());
  const si = presenzaSi();

  // Una riga del foglio per ogni persona: Nome e cognome, Persone ("1 di 3"), Presenza, la sua Nota
  const righe = nomi.map((nome, i) => new URLSearchParams({
    nome,
    ospiti: `${i + 1} di ${nomi.length}`,
    presenza: si ? "Sì" : "No",
    note: note[i] || "",
    invito: form.invito.value,
  }));

  btn.disabled = true;
  btn.textContent = "Invio in corso…";
  mostraCaricamento(msg);
  try {
    // Invio una persona alla volta, così le righe restano in ordine.
    // Il ringraziamento compare solo se Google ha confermato TUTTE le righe.
    for (let i = 0; i < righe.length; i++) {
      const chiave = righe[i].toString();
      if (righeSalvate.has(chiave)) continue;
      await inviaRiga(righe[i]);
      righeSalvate.add(chiave);
    }

    // Al posto del modulo compare un grande messaggio di ringraziamento
    const grazie = document.createElement("div");
    grazie.className = "rsvp__grazie";
    grazie.setAttribute("role", "status");
    const titolo = document.createElement("p");
    titolo.className = "rsvp__grazie-titolo";
    const testo = document.createElement("p");
    testo.className = "rsvp__grazie-testo";
    if (si) {
      titolo.textContent = "Grazie, non vediamo l'ora di festeggiare insieme";
      testo.textContent = "🤍";
    } else {
      titolo.textContent = "Grazie per avercelo fatto sapere";
      testo.textContent = "Ci dispiace non potervi avere con noi: vi penseremo con affetto in questo giorno speciale. 🤍";
    }
    msg.classList.remove("loading");
    msg.textContent = "";
    grazie.append(titolo, testo);
    [...form.children].forEach(el => (el.hidden = true));
    form.append(grazie);
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (err) {
    const salvati = nomi.filter((n, i) => righeSalvate.has(righe[i].toString()));
    const mancanti = nomi.filter((n, i) => !righeSalvate.has(righe[i].toString()));
    mostraErrore(msg, salvati, mancanti);
  } finally {
    btn.disabled = false;
    btn.textContent = "Invia conferma";
  }
});

/* ===== Cartina: pop-up delle tappe ===== */
(() => {
  // Foto di ogni tappa: file in assets/tappe/ (aggiungerne quante si vuole)
  const TAPPE = {
    1: { nome: "Buenos Aires", foto: ["buenosaires1.jpg", "buenosaires2.jpg", "buenosaires3.jpg", "buenosaires4.jpg", "buenosaires5.jpg", "buenosaires6.jpg"] },
    2: { nome: "Península Valdés", foto: ["valdes1.jpg", "valdes2.jpg", "valdes3.jpg", "valdes4.jpg"] },
    3: { nome: "Ushuaia", foto: ["ushuaia1.jpg", "ushuaia2.jpg", "ushuaia3.jpg", "ushuaia4.avif"] },
    4: { nome: "El Calafate e El Chaltén", foto: ["calafate1.jpg", "calafate2.jpg", "calafate3.jpg", "calafate4.jpg", "calafate5.jpg", "calafate6.jpg"] },
    5: { nome: "Aruba", foto: ["aruba1.jpg", "aruba2.jpg", "aruba3.jpg", "aruba4.jpg"] },
  };
  const pop = document.getElementById("tappaPop");
  if (!pop) return;
  const img = pop.querySelector(".tappa-pop__img");
  const prev = pop.querySelector(".tappa-pop__nav--prev");
  const next = pop.querySelector(".tappa-pop__nav--next");
  const dots = pop.querySelector(".tappa-pop__dots");
  let tappa = null, i = 0, lastBtn = null;

  const show = () => {
    const foto = tappa.foto;
    img.hidden = !foto.length;
    if (foto.length) { img.src = "assets/tappe/" + foto[i]; img.alt = tappa.nome; }
    prev.hidden = next.hidden = foto.length < 2;
    dots.innerHTML = foto.length > 1 ? foto.map((_, k) => k === i ? "<b>●</b>" : "●").join(" ") : "";
  };
  const open = (n, btn) => {
    tappa = TAPPE[n]; i = 0; lastBtn = btn;
    pop.querySelector(".tappa-pop__num").textContent = "Tappa " + n;
    pop.querySelector(".tappa-pop__title").textContent = tappa.nome;
    show();
    pop.hidden = false; document.body.classList.add("no-scroll");
    pop.querySelector(".tappa-pop__close").focus();
  };
  const close = () => {
    pop.hidden = true; document.body.classList.remove("no-scroll");
    if (lastBtn) lastBtn.focus();
  };
  const step = (d) => { const n = tappa.foto.length; if (n > 1) { i = (i + d + n) % n; show(); } };

  document.querySelectorAll(".map-pin").forEach((b) =>
    b.addEventListener("click", () => open(b.dataset.tappa, b)));
  pop.querySelector(".tappa-pop__close").addEventListener("click", close);
  pop.addEventListener("click", (e) => { if (e.target === pop) close(); });
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  document.addEventListener("keydown", (e) => {
    if (pop.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  let x0 = null;
  img.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  img.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  });
})();
