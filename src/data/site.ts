const domain = 'medidraken.com';

export const siteConfig = {
  name: 'Medidraken',
  legalName: 'Din Hälsa-Medidraken',
  alternateName: 'Medidraken Hälsans Mottagning',
  orgNumber: '680108-XXXX',
  domain,
  url: `https://www.${domain}`,
  phone: {
    display: '+46 70-581 40 98',
    clean: '+46705814098'
  },
  phones: {
    linnea: {
      name: 'Linnéa',
      display: '+46 70-581 40 98',
      clean: '+46705814098',
      role: 'Bokning av behandling'
    },
    johannes: {
      name: 'Johannes',
      display: '+46 70-581 40 86',
      clean: '+46705814086',
      role: 'Kurser, upplevelser, företag & övriga frågor'
    }
  },
  email: `info@${domain}`,
  addresses: {
    gnesta: {
      street: 'Dalgatan 20',
      zip: '646 32',
      city: 'Gnesta',
      full: 'Dalgatan 20, 646 32 Gnesta',
      // Full place URL with @…,17z so "Visa på Google Maps" opens at street level (share links keep the zoom they were made at).
      mapUrl: 'https://www.google.com/maps/place/Medidraken+H%C3%A4lsans+Mottagning/@59.0426694,17.3161085,17z/data=!4m6!3m5!1s0x465f2d71063e7385:0xef23734e79c3478!8m2!3d59.0426694!4d17.3161085!16s%2Fg%2F11hz0fl0n_?hl=sv',
      embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2052.3579067355968!2d17.31356597749526!3d59.042719074476736!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x465f2d71063e7385%3A0xef23734e79c3478!2sMedidraken%20H%C3%A4lsans%20Mottagning!5e0!3m2!1ssv!2sse!4v1795806164182!5m2!1ssv!2sse'
    },
    nykoping: {
      street: 'Östra Storgatan 2',
      zip: '611 34',
      city: 'Nyköping',
      full: 'Östra Storgatan 2, 611 34 Nyköping',
      mapUrl: 'https://www.google.com/maps/place/Medidraken+H%C3%A4lsans+Mottagning/@58.7539233,17.0129832,17z/data=!4m6!3m5!1s0x465f2d6dfff389ed:0xc91c9c843caa656a!8m2!3d58.7539233!4d17.0129832!16s%2Fg%2F1hc3zqj9f?hl=sv',
      embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2052.3579067355968!2d17.0129832!3d58.7539233!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x465f2d6dfff389ed%3A0xc91c9c843caa656a!2sMedidraken%20H%C3%A4lsans%20Mottagning!5e0!3m2!1ssv!2sse!4v1795806057027!5m2!1ssv!2sse'
    },
    oxelosund: {
      street: 'Föreningsgatan 30',
      zip: '613 31',
      city: 'Oxelösund',
      full: 'Föreningsgatan 30, 613 31 Oxelösund',
      mapUrl: 'https://www.google.com/maps/place/Medidraken+H%C3%A4lsans+Mottagning/@58.6746785,17.1114411,17z/data=!4m6!3m5!1s0x4658cde5fdf94853:0xb33a2420f5f81233!8m2!3d58.6746785!4d17.1114411!16s%2Fg%2F11rqtgx29g?hl=sv',
      embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2074.2933148335637!2d17.10886617747553!3d58.674678474303896!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x4658cde5fdf94853%3A0xb33a2420f5f81233!2sMedidraken%20H%C3%A4lsans%20Mottagning!5e0!3m2!1ssv!2sse!4v1795806254068!5m2!1ssv!2sse'
    }
  },
  social: {
    facebook: 'https://www.facebook.com/Medidraken/?locale=sv_SE',
    // instagram: 'https://instagram.com/shufflaz',
    // linkedin: 'https://www.linkedin.com/company/medidraken',
    // x: 'https://x.com/medidraken',
    // youtube: 'https://www.youtube.com/medidraken',
  }
};
