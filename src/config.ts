/**
 * EDIT ME. Links and email are taken from Nandana's earlier portfolio. Change any of them here.
 *
 * - url:  the full link, for example https://github.com/your-name. Leave '' to show a placeholder.
 * - handle: the text shown beside the label, for example @your-name.
 * - email: your address. Leave '' until you are ready to publish it.
 * - certificatesUrl: the Drive folder with your certificates (already set).
 * - formEndpoint: paste a form service URL (Formspree, Web3Forms, Getform...) to make the contact form send.
 *   The form posts JSON { name, email, message } and expects a 2xx response.
 */
export interface Social {
  id: string;
  label: string;
  url: string;
  handle: string;
}

export const config: { email: string; socials: Social[]; formEndpoint: string; certificatesUrl: string } = {
  // Shared Google Drive folder holding the certificate files. Make sure sharing is set to "Anyone with the link".
  certificatesUrl: 'https://drive.google.com/drive/folders/1oAHSK-b6zakrMq0l3WWjCO17JI_OvrA3?usp=sharing',
  email: 'nandanaretheesan@gmail.com',
  socials: [
    { id: 'github', label: 'GitHub', url: 'https://github.com/Nandana-MR', handle: 'Nandana-MR' },
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/nandana-m-r-222378376/', handle: 'Nandana M R' },
    { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/nan_dana.m.r/', handle: '@nan_dana.m.r' },
  ],
  formEndpoint: '',
};
