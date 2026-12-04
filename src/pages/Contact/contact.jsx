import React, { useState } from "react";
import { createContactForm } from "../../graphql/mutations";
import { API, graphqlOperation } from "../../utils/apiClient";
import toast from "react-hot-toast";
import { WhatsAppLink } from "../../components/booking/BookingIntro";
import { isPreview } from "../../utils/previewMode";
export default function Contact() {
  const initial = {
    name: "",
    email: "",
    phone: "",
    phoneType: "CELULAR",
    subject: "",
    message: ""
  };
  const [fields, setFields] = useState(initial);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const change = event => setFields({
    ...fields,
    [event.target.name]: event.target.value
  });
  const submit = async event => {
    event.preventDefault();
    if (sending) return;
    if (!fields.name.trim() || !fields.subject.trim() || !fields.message.trim()) {
      setStatus("Completa tu nombre, el asunto y tu mensaje.");
      return;
    }
    setSending(true);
    setStatus("");
    try {
      const response = await API.graphql(graphqlOperation(createContactForm, {
        input: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]))
      }));
      if (!response.data?.createContactForm || response.errors?.length) throw new Error("No se pudo enviar");
      toast.success(isPreview ? "Formulario de prueba completado, sin envío." : "Mensaje enviado. Nos pondremos en contacto contigo.");
      setStatus(isPreview ? "Formulario probado. No se envió ningún mensaje." : "Mensaje enviado. Gracias por escribirnos.");
      setFields(initial);
    } catch {
      setStatus("No pudimos enviar tu mensaje. Intenta de nuevo o contáctanos por WhatsApp.");
    } finally {
      setSending(false);
    }
  };
  return <div>
    <header className="page-hero">
      <div className="content-width">
        <p className="eyebrow">Planeemos tu próxima aventura</p>
        <h1>Contacto y cotizaciones</h1>
        <p>Cuéntanos cuándo viajas, desde dónde sales y cuántas personas vienen contigo.</p>
      </div>
    </header>
    <section className="content-width section-space contact-grid">
      <div className="contact-details">
        <h2>Hablemos de tu viaje</h2>
        <p>Consulta nuestros tours, paquetes con hotel y recorridos 4x4. Te ayudamos a elegir y confirmar disponibilidad.</p>
        <p>
          <a href="mailto:sorprendentetour@gmail.com">sorprendentetour@gmail.com</a>
          <br />
          <a href="tel:+524441890212">Celular: +52 444 189 0212</a>
          <br />
          <a href="tel:+524896880496">Oficina: +52 489 688 0496</a>
        </p>
        <p>Miguel Hidalgo 203, Zona Centro, Xilitla, San Luis Potosí, C. P. 79900, México.</p>
        <p><a href="https://www.google.com/maps/search/?api=1&query=Miguel+Hidalgo+203+Xilitla+San+Luis+Potosi" target="_blank" rel="noopener noreferrer">Ver ubicación en el mapa ↗</a></p>
        <WhatsAppLink placement="contacto">Escribir por WhatsApp</WhatsAppLink>
      </div>
      <form className="contact-form" onSubmit={submit} aria-busy={sending}>
        <h2>Envíanos un mensaje</h2>
        <label>
          Nombre
          <input name="name" autoComplete="name" required maxLength={100} value={fields.name} onChange={change} />
        </label>
        <label>
          Correo electrónico
          <input name="email" type="email" autoComplete="email" required maxLength={150} value={fields.email} onChange={change} />
        </label>
        <label>
          Teléfono de 10 dígitos
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" pattern="[0-9]{10}" required maxLength={10} value={fields.phone} onChange={change} />
        </label>
        <label>
          Tipo de teléfono
          <select name="phoneType" value={fields.phoneType} onChange={change}>
            <option value="CELULAR">Celular</option>
            <option value="LOCAL">Local</option>
          </select>
        </label>
        <label>
          Asunto
          <input name="subject" required maxLength={150} value={fields.subject} onChange={change} />
        </label>
        <label>
          Mensaje
          <textarea name="message" required rows={6} maxLength={3000} placeholder="Recorrido, fecha, adultos, niños y ciudad de salida" value={fields.message} onChange={change} />
        </label>
        <button className="button button-primary" type="submit" disabled={sending}>{sending ? "Enviando…" : "Enviar mensaje"}</button>
        <p role="status" aria-live="polite">{status}</p>
      </form>
    </section>
  </div>;
}
