import React, { useEffect, useRef } from 'react';

function loadAdsense(client) {
  const src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = src;
  document.head.appendChild(script);
}

/** One AdSense unit. It is requested once, when its panel is really on screen: a hidden one has no width. */
export default function StudioAd({ client, slot }) {
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting) || el.clientWidth < 120) return;
      watch.disconnect();
      if (el.dataset.asked) return;
      el.dataset.asked = '1';
      loadAdsense(client);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // An ad blocker or a refused ad must not disturb the studio
      }
    }, { rootMargin: '100px' });
    watch.observe(el);
    return () => watch.disconnect();
  }, [client]);

  return (
    <aside className="studio-ad" ref={box}>
      বিজ্ঞাপন
      <ins
        className="adsbygoogle"
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="false"
        {...(window.location.hostname === 'localhost' ? { 'data-adtest': 'on' } : {})}
      />
    </aside>
  );
}
