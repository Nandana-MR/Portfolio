import { useState, type FormEvent } from 'react';
import { config } from '../../config';
import { Reveal } from '../Reveal';
import { RobotHost } from '../RobotHost';
import { SplitText } from '../SplitText';
import { useToast } from '../Toast';
import { useMagnetic } from '../../hooks/useMagnetic';
import { copyText } from '../../lib/utils';

type Status = { kind: 'idle' | 'sending' | 'ok' | 'bad'; text: string };
type Errors = { name?: string; email?: string; msg?: string };

export function Contact() {
  const toast = useToast();
  const submitRef = useMagnetic<HTMLButtonElement>();
  const [v, setV] = useState({ name: '', email: '', msg: '' });
  const [errs, setErrs] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle', text: '' });
  const [canCopy, setCanCopy] = useState(false);

  const validate = () => {
    const e: Errors = {};
    if (!v.name.trim()) e.name = 'Please tell me your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Enter an email I can reply to, like name@example.com.';
    if (v.msg.trim().length < 5) e.msg = 'Write at least a few words.';
    setErrs(e);
    const first = e.name ? 'fName' : e.email ? 'fEmail' : e.msg ? 'fMsg' : '';
    if (first) document.getElementById(first)?.focus();
    return !first;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setCanCopy(false);
    setStatus({ kind: 'idle', text: '' });
    if (!validate()) return;
    if (!config.formEndpoint) {
      // No form service connected: hand the message to the visitor's email app, addressed to Nandana.
      const subject = encodeURIComponent(`Message from ${v.name.trim()}`);
      const body = encodeURIComponent(`${v.msg.trim()}\n\n${v.name.trim()}\n${v.email.trim()}`);
      window.location.href = `mailto:${config.email}?subject=${subject}&body=${body}`;
      window.dispatchEvent(new Event('robot:cheer'));
      setStatus({ kind: 'ok', text: 'Your email app should open with the message ready to send. If nothing opens, copy the message and email it to ' + config.email + '.' });
      setCanCopy(true);
      return;
    }
    setStatus({ kind: 'sending', text: 'Sending...' });
    try {
      const res = await fetch(config.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ name: v.name.trim(), email: v.email.trim(), message: v.msg.trim() }) });
      if (!res.ok) throw new Error(String(res.status));
      window.dispatchEvent(new Event('robot:cheer'));
      setStatus({ kind: 'ok', text: `Thank you, ${v.name.trim()}. Your message is on its way and I will reply soon.` });
      setV({ name: '', email: '', msg: '' });
    } catch {
      window.dispatchEvent(new CustomEvent('robot:mood', { detail: { mood: 'sad', secs: 2.5 } }));
      setStatus({ kind: 'bad', text: 'Something went wrong and the message was not sent. Check your connection and try again, or copy it and send it by email.' });
      setCanCopy(true);
    }
  };

  const field = (id: 'name' | 'email' | 'msg', domId: string, label: string, input: 'text' | 'email' | 'area') => {
    const common = { id: domId, name: id, value: v[id], required: true, 'aria-invalid': !!errs[id], 'aria-describedby': `${domId}Err`, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((p) => ({ ...p, [id]: e.target.value })) };
    return (
      <div className="field">
        <label htmlFor={domId}>{label}</label>
        {input === 'area' ? <textarea {...common} /> : <input {...common} type={input} autoComplete={id === 'name' ? 'name' : 'email'} />}
        <span className="err" id={`${domId}Err`}>{errs[id]}</span>
      </div>
    );
  };

  return (
    <section className="contact" id="contact" aria-labelledby="conH">
      <div className="wrap contact-grid">
        <div className="contact-copy">
          <Reveal as="p" className="eyebrow">Contact</Reveal>
          <SplitText id="conH" segs={[{ t: "Let's make something " }, { t: 'together.', em: true }]} />
          <Reveal as="p" className="lede">Got a project, a research question or just an idea you want to talk through? I'd love to hear it. Send a note and I'll write back.</Reveal>
          <div className="contact-robot"><RobotHost variant="contact" ready /></div>
          <Reveal as="p" className="hero-meta">
            Email: {config.email || 'your@email.com (placeholder)'}{' '}
            <button className="mini mini-inline"
              onClick={async () => { if (!config.email) { toast('Email not added yet. Set it in src/config.ts.'); return; } toast((await copyText(config.email)) ? 'Email copied' : 'Select the address and copy it'); }}>Copy</button>
          </Reveal>
        </div>
        <Reveal className="form-wrap">
          <form className="form" onSubmit={submit} noValidate onFocusCapture={() => window.dispatchEvent(new CustomEvent('robot:mood', { detail: { mood: 'thinking', secs: 5 } }))}>
            {field('name', 'fName', 'Your name', 'text')}
            {field('email', 'fEmail', 'Your email', 'email')}
            {field('msg', 'fMsg', 'Message', 'area')}
            <div className="form-actions">
              <button ref={submitRef} className="btn btn-primary" type="submit" disabled={status.kind === 'sending'}>Send message <span className="arr" aria-hidden="true">&rarr;</span></button>
              {canCopy && (
                <button className="mini" type="button"
                  onClick={async () => toast((await copyText(`From: ${v.name} <${v.email}>\n\n${v.msg}`)) ? 'Message copied' : 'Select the text and copy it')}>Copy message</button>
              )}
            </div>
            <p className={`form-status${status.kind === 'ok' ? ' ok' : status.kind === 'bad' ? ' bad' : ''}`} role="status" aria-live="polite">{status.text}</p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
