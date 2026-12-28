/* Mira, the website assistant.
 *
 * Answers come from the site's own texts: the FAQ, pricing and product texts in
 * the `translations` dictionary on every page (so Mira speaks the page's language
 * and follows any change to them), and, on English pages, the Terms and Privacy
 * pages. If you change those two pages, update the "Terms and Privacy" topics below.
 *
 * Everything runs in the visitor's browser. No AI service, no key, no running
 * cost, and nothing a visitor types is sent anywhere.
 */
(function () {
  const EMAIL = 'info@axionast.com';

  const $ = id => document.getElementById(id);
  const panel = $('chatPanel'), fab = $('chatFab'), log = $('chatMessages'), form = $('chatForm'), input = $('chatInput');
  if (!panel || !fab || !log || !form || !input) return;

  const lang = PAGE_LANG;
  const home = lang === 'en' ? '/' : `/${lang}/`;
  const tx = key => t(lang, key);   // a text that isn't a key comes back as it is

  /* ---------- Mira's own words, by language ---------- */
  const UI = {
    en: { hello: "Hi, I'm Mira", intro: 'Ask me about product claims, plans, or how Axion Regulus works.', status: 'Automated assistant', popular: 'Popular questions', related: 'You could also ask', unsure: 'Did you mean one of these?', unknown: "I don't have a reliable answer to that, and I'd rather not guess. Our team can help.", email: 'Email this question', contact: 'Contact form', thanks: "You're welcome! Anything else you'd like to know?", bye: 'Thanks for stopping by. Come back any time.', note: 'Automated answers for general information, not legal advice.', restart: 'Start again', close: 'Close chat', open: 'Chat with Mira', teaser: 'Questions about product claims? Ask me.', subject: 'Question from the website' },
    de: { hello: 'Hallo, ich bin Mira', intro: 'Fragen Sie mich zu Produktaussagen, Tarifen oder zur Funktionsweise von Axion Regulus.', status: 'Automatischer Assistent', popular: 'Häufige Fragen', related: 'Das könnte Sie auch interessieren', unsure: 'Meinten Sie eine dieser Fragen?', unknown: 'Darauf habe ich keine verlässliche Antwort und möchte nicht raten. Unser Team hilft Ihnen gern.', email: 'Frage per E-Mail senden', contact: 'Kontaktformular', thanks: 'Gern geschehen! Möchten Sie noch etwas wissen?', bye: 'Danke für Ihren Besuch. Bis zum nächsten Mal.', note: 'Automatische Antworten zur allgemeinen Information, keine Rechtsberatung.', restart: 'Neu beginnen', close: 'Chat schließen', open: 'Mit Mira chatten', teaser: 'Fragen zu Produktaussagen? Fragen Sie mich.', subject: 'Frage von der Website' },
    fr: { hello: 'Bonjour, je suis Mira', intro: "Posez-moi vos questions sur les allégations produit, les offres ou le fonctionnement d'Axion Regulus.", status: 'Assistante automatisée', popular: 'Questions fréquentes', related: 'Vous pourriez aussi demander', unsure: "Vouliez-vous dire l'une de ces questions ?", unknown: "Je n'ai pas de réponse fiable à cette question et je préfère ne pas deviner. Notre équipe peut vous aider.", email: 'Envoyer cette question par e-mail', contact: 'Formulaire de contact', thanks: 'Avec plaisir ! Autre chose ?', bye: 'Merci de votre visite. À bientôt.', note: "Réponses automatiques à titre d'information générale, sans valeur de conseil juridique.", restart: 'Recommencer', close: 'Fermer le chat', open: 'Discuter avec Mira', teaser: 'Des questions sur vos allégations ? Demandez-moi.', subject: 'Question depuis le site' },
    es: { hello: 'Hola, soy Mira', intro: 'Pregúnteme sobre declaraciones de producto, planes o cómo funciona Axion Regulus.', status: 'Asistente automática', popular: 'Preguntas frecuentes', related: 'También puede preguntar', unsure: '¿Se refiere a alguna de estas preguntas?', unknown: 'No tengo una respuesta fiable y prefiero no adivinar. Nuestro equipo puede ayudarle.', email: 'Enviar esta pregunta por correo', contact: 'Formulario de contacto', thanks: '¡De nada! ¿Quiere saber algo más?', bye: 'Gracias por su visita. Vuelva cuando quiera.', note: 'Respuestas automáticas de información general; no son asesoramiento jurídico.', restart: 'Empezar de nuevo', close: 'Cerrar chat', open: 'Chatear con Mira', teaser: '¿Dudas sobre las declaraciones de su producto? Pregúnteme.', subject: 'Pregunta desde el sitio web' },
    ru: { hello: 'Здравствуйте, я Mira', intro: 'Спросите меня о заявлениях о продукте, тарифах или о том, как работает Axion Regulus.', status: 'Автоматический помощник', popular: 'Популярные вопросы', related: 'Также можно спросить', unsure: 'Возможно, вы имели в виду:', unknown: 'У меня нет надёжного ответа, и я не хочу гадать. Наша команда поможет вам.', email: 'Отправить вопрос по почте', contact: 'Форма связи', thanks: 'Пожалуйста! Хотите узнать что-нибудь ещё?', bye: 'Спасибо за визит. Возвращайтесь в любое время.', note: 'Автоматические ответы для общей информации, не юридическая консультация.', restart: 'Начать заново', close: 'Закрыть чат', open: 'Чат с Mira', teaser: 'Есть вопросы о заявлениях о продукте? Спросите меня.', subject: 'Вопрос с сайта' },
    ar: { hello: 'مرحبًا، أنا Mira', intro: 'اسألني عن ادعاءات المنتجات أو الباقات أو طريقة عمل Axion Regulus.', status: 'مساعد آلي', popular: 'أسئلة شائعة', related: 'يمكنك أن تسأل أيضًا', unsure: 'هل تقصد أحد هذه الأسئلة؟', unknown: 'ليست لدي إجابة موثوقة عن ذلك، وأفضّل ألا أخمّن. يمكن لفريقنا مساعدتك.', email: 'أرسل هذا السؤال بالبريد', contact: 'نموذج التواصل', thanks: 'على الرحب والسعة! هل تود معرفة شيء آخر؟', bye: 'شكرًا لزيارتك. نرحب بك في أي وقت.', note: 'إجابات آلية لمعلومات عامة، وليست استشارة قانونية.', restart: 'ابدأ من جديد', close: 'إغلاق المحادثة', open: 'تحدث مع Mira', teaser: 'لديك أسئلة عن ادعاءات منتجك؟ اسألني.', subject: 'سؤال من الموقع' },
    it: { hello: 'Ciao, sono Mira', intro: 'Chiedimi dei claim di prodotto, dei piani o di come funziona Axion Regulus.', status: 'Assistente automatica', popular: 'Domande frequenti', related: 'Potresti anche chiedere', unsure: 'Intendevi una di queste domande?', unknown: 'Non ho una risposta affidabile e preferisco non tirare a indovinare. Il nostro team può aiutarti.', email: 'Invia questa domanda via email', contact: 'Modulo di contatto', thanks: 'Prego! Vuoi sapere altro?', bye: 'Grazie della visita. Torna quando vuoi.', note: 'Risposte automatiche a scopo informativo generale, non consulenza legale.', restart: 'Ricomincia', close: 'Chiudi chat', open: 'Chatta con Mira', teaser: 'Domande sui claim di prodotto? Chiedi a me.', subject: 'Domanda dal sito' },
    pt: { hello: 'Olá, sou a Mira', intro: 'Pergunte-me sobre alegações de produto, planos ou como funciona a Axion Regulus.', status: 'Assistente automática', popular: 'Perguntas frequentes', related: 'Também pode perguntar', unsure: 'Quis dizer uma destas perguntas?', unknown: 'Não tenho uma resposta fiável e prefiro não adivinhar. A nossa equipa pode ajudar.', email: 'Enviar esta pergunta por e-mail', contact: 'Formulário de contacto', thanks: 'De nada! Quer saber mais alguma coisa?', bye: 'Obrigada pela visita. Volte sempre.', note: 'Respostas automáticas de informação geral; não são aconselhamento jurídico.', restart: 'Recomeçar', close: 'Fechar chat', open: 'Conversar com a Mira', teaser: 'Dúvidas sobre alegações de produto? Pergunte-me.', subject: 'Pergunta do site' },
    zh: { hello: '您好，我是 Mira', intro: '欢迎咨询产品宣称、方案价格或 Axion Regulus 的工作方式。', status: '自动助手', popular: '常见问题', related: '您还可以问', unsure: '您想问的是以下问题吗？', unknown: '这个问题我没有可靠的答案，也不想随意猜测。我们的团队可以为您解答。', email: '通过邮件发送此问题', contact: '联系表单', thanks: '不客气！还想了解什么吗？', bye: '感谢您的访问，欢迎随时回来。', note: '自动回复仅供一般参考，不构成法律意见。', restart: '重新开始', close: '关闭聊天', open: '与 Mira 聊天', teaser: '对产品宣称有疑问？问我吧。', subject: '来自网站的问题' },
    ja: { hello: 'こんにちは、Miraです', intro: '製品表示、料金プラン、Axion Regulusの仕組みについてお尋ねください。', status: '自動アシスタント', popular: 'よくある質問', related: 'こちらもご覧ください', unsure: 'お探しの質問はこちらですか？', unknown: '確かな回答がないため、推測でのお答えは控えます。担当チームがご案内します。', email: 'この質問をメールで送る', contact: 'お問い合わせフォーム', thanks: 'どういたしまして。ほかに知りたいことはありますか？', bye: 'ご利用ありがとうございました。またいつでもどうぞ。', note: '自動回答は一般的な情報であり、法的助言ではありません。', restart: '最初からやり直す', close: 'チャットを閉じる', open: 'Miraに質問する', teaser: '製品表示についてご質問はありますか？', subject: 'ウェブサイトからの質問' },
    hi: { hello: 'नमस्ते, मैं Mira हूँ', intro: 'मुझसे प्रोडक्ट क्लेम, प्लान या Axion Regulus के काम करने के तरीके के बारे में पूछें।', status: 'स्वचालित सहायक', popular: 'लोकप्रिय सवाल', related: 'आप यह भी पूछ सकते हैं', unsure: 'क्या आपका मतलब इनमें से किसी सवाल से था?', unknown: 'मेरे पास इसका भरोसेमंद जवाब नहीं है और मैं अंदाज़ा नहीं लगाना चाहती। हमारी टीम आपकी मदद कर सकती है।', email: 'यह सवाल ईमेल करें', contact: 'संपर्क फ़ॉर्म', thanks: 'आपका स्वागत है! क्या आप कुछ और जानना चाहेंगे?', bye: 'आने के लिए धन्यवाद। कभी भी वापस आएँ।', note: 'स्वचालित जवाब सामान्य जानकारी के लिए हैं, कानूनी सलाह नहीं।', restart: 'फिर से शुरू करें', close: 'चैट बंद करें', open: 'Mira से चैट करें', teaser: 'प्रोडक्ट क्लेम के बारे में सवाल? मुझसे पूछें।', subject: 'वेबसाइट से सवाल' },
    ko: { hello: '안녕하세요, Mira입니다', intro: '제품 표시·광고 문구, 요금제, Axion Regulus 작동 방식에 대해 물어보세요.', status: '자동 도우미', popular: '자주 묻는 질문', related: '이런 질문도 해보세요', unsure: '혹시 이 질문이신가요?', unknown: '확실한 답변이 없어 추측하지 않겠습니다. 저희 팀이 도와드리겠습니다.', email: '이 질문을 이메일로 보내기', contact: '문의 양식', thanks: '천만에요! 더 궁금한 점이 있으신가요?', bye: '방문해 주셔서 감사합니다. 언제든 다시 오세요.', note: '자동 답변은 일반 정보이며 법률 자문이 아닙니다.', restart: '다시 시작', close: '채팅 닫기', open: 'Mira와 채팅하기', teaser: '제품 문구에 대해 궁금하신가요? 물어보세요.', subject: '웹사이트 문의' }
  };
  const ui = UI[lang] || UI.en;

  /* ---------- What Mira knows ----------
   * q: text shown as the question; a: text(s) of the answer; kw: extra English
   * phrases people use; to: page to link to; rel: follow-up topics. */
  const list = (...keys) => () => keys.map(k => '• ' + tx(k)).join('\n');
  const join = (...parts) => () => parts.map(p => typeof p === 'function' ? p() : tx(p)).join('\n\n');
  const KB = [
    { id: 'what', q: 'faq.q1', a: 'faq.a1', kw: 'what is regulus|what does axion do|about the product|what is this|explain the product|overview', to: 'product/', rel: 'how markets trial' },
    { id: 'how', q: 'faq.q2', a: 'faq.a2', kw: 'how it works|process|workflow|steps|how do i use it|get started|setup|onboarding', to: 'product/', rel: 'output decision trial' },
    { id: 'decision', q: 'faq.q3', a: 'faq.a3', kw: 'human review|human in the loop|who approves|final say|fully automated|approval', to: 'product/', rel: 'guarantee roles output' },
    { id: 'content', q: 'faq.q4', a: 'faq.a4', kw: 'what can you check|check my website|check instagram posts|influencer posts|amazon listing|noon listing|packaging|brochure|content types|check ads', to: 'industries/', rel: 'output industries trial' },
    { id: 'own', q: 'faq.q5', a: 'faq.a5', kw: 'upload our policies|own rules|custom rules|sop|brand guidelines|internal policy', rel: 'frameworks other how' },
    { id: 'output', q: 'faq.q6', a: 'faq.a6', kw: 'report|results|findings|what do i get|suggested fix|recommendations|evidence|audit report', to: 'features/', rel: 'score decision scan' },
    { id: 'guarantee', q: 'faq.q7', a: 'faq.a7', kw: 'guarantee|100 percent compliant|accuracy|how accurate|accurate|reliable|can it be wrong|mistakes|errors|miss something|trust the results|certified|certificate|government approved', rel: 'decision legal output' },
    { id: 'ai', q: 'faq.q8', a: 'faq.a8', kw: 'how is ai used|what ai|role of ai|artificial intelligence', rel: 'decision why guarantee' },
    { id: 'security', q: 'faq.q9', a: 'faq.a9', kw: 'security|secure|safe|privacy|data protection|confidential|encryption|protect our data', rel: 'roles legal contact' },
    { id: 'legal', q: 'faq.q10', a: 'faq.a10', kw: 'legal advice|lawyer|replace consultant|replace our compliance team|replace expert', rel: 'guarantee decision gmarket' },
    { id: 'frameworks', q: 'faq.q11', a: 'faq.a11', kw: 'which regulations|which laws|jurisdictions|fda|efsa|esma|mohap|fssai|dubai municipality|gcc|saudi|sfda|uae rules|europe|usa|uk|india|switzerland|russia|halal', to: 'industries/', rel: 'markets own languages' },
    { id: 'evaluate', q: 'faq.q12', a: 'faq.a12', kw: 'book a demo|demo|see it in action|walkthrough|test it|evaluate|show me|meeting', to: 'contact/', linkText: 'cta.b1', rel: 'trial plans contact' },
    { id: 'markets', q: 'faq.q13', a: 'faq.a13', kw: 'which countries|how many rules|countries covered|markets covered|regulator sources|ad platforms|meta|google ads|tiktok', rel: 'frameworks own languages' },
    { id: 'languages', q: 'faq.q14', a: 'faq.a14', kw: 'languages|arabic|multilingual|translate|translation|english and arabic', rel: 'markets content how' },
    { id: 'other', q: 'faq.q15', a: 'faq.a15', kw: 'other industries|finance|bank|medical devices|real estate|tobacco|pet food|crypto|another industry', to: 'industries/', rel: 'industries own contact' },
    { id: 'trial', q: 'faq.q16', a: 'faq.a16', kw: 'free trial|trial|try for free|free version|credit card needed|start free', to: 'pricing/', linkText: 'price.trialCta', rel: 'scan plans evaluate' },
    { id: 'login', q: 'faq.q17', a: 'faq.a17', kw: 'login|log in|sign in|my account|password|cannot access|app link', href: 'https://ai.axionast.com', linkText: 'nav.login', rel: 'trial contact' },
    { id: 'scan', q: 'faq.q18', a: 'faq.a18', kw: 'what is a scan|scan count|unused scans|rollover|roll over|carry over|credits', to: 'pricing/', rel: 'extra plans trial' },

    { id: 'plans', q: 'nav.pricing', a: join(list_plan, 'price.save2', 'price.note'), kw: 'price|pricing|cost|how much|how much does it cost|plans|subscription|quote|fee|charge|starter|plus|pro|cheap|expensive|discount', to: 'pricing/', rel: 'trial scan pay' },
    { id: 'vat', q: 'price.fq1', a: 'price.fa1', kw: 'vat|tax', to: 'pricing/', rel: 'plans pay monthly' },
    { id: 'monthly', q: 'price.fq2', a: 'price.fa2', kw: 'pay monthly|annual billing|yearly|contract length|billing', to: 'pricing/', rel: 'plans pay scan' },
    { id: 'extra', q: 'price.fq3', a: 'price.fa3', kw: 'run out of scans|more scans|extra scans|scan pack|top up|add on|addons|limit', to: 'pricing/', rel: 'scan plans enterprise' },
    { id: 'enterprise', q: 'price.fq4', a: join('price.fa4', list('price.entF1', 'price.entF2', 'price.entF3', 'price.entF4')), kw: 'enterprise|private cloud|on premise|on-premise|self hosted|integration|integrations|integrate|api|custom setup|large company', to: 'contact/', rel: 'plans security contact' },
    { id: 'pay', q: 'price.fq5', a: 'price.fa5', kw: 'how do i pay|how to pay|payment|payment methods|bank transfer|invoice|pay by card|credit card payment|stripe', to: 'pricing/', rel: 'vat monthly plans' },

    { id: 'features', q: 'feat.title', a: list('feat.f1t', 'feat.f3t', 'feat.f5t', 'feat.f7t', 'feat.f8t', 'feat.f9t', 'feat.f11t', 'feat.f12t', 'feat.f13t'), kw: 'features|capabilities|functions|what can it do|functionality', to: 'features/', rel: 'output score roles' },
    { id: 'score', q: 'feat.f4t', a: join('feat.f4d', 'feat.f6d'), kw: 'compliance score|scoring|score|confidence score|risk level', to: 'features/', rel: 'output guarantee dispute' },
    { id: 'dispute', q: 'feat.f10t', a: 'feat.f10d', kw: 'dispute|disagree|challenge a finding|appeal|false positive|wrong finding', to: 'features/', rel: 'decision guarantee roles' },
    { id: 'roles', q: 'feat.f11t', a: 'feat.f11d', kw: 'roles|permissions|team members|users|invite colleagues|access control', to: 'features/', rel: 'security plans decision' },
    { id: 'dashboard', q: 'feat.f12t', a: 'feat.f12d', kw: 'dashboard|reporting|analytics|trends|management view', to: 'features/', rel: 'output features score' },
    { id: 'changes', q: 'feat.f15t', a: 'feat.f15d', kw: 'regulation changes|new regulations|rules updated|regulatory updates|how often updated|up to date|law changes', to: 'features/', rel: 'frameworks markets own' },
    { id: 'why', q: 'why.cmpTitle', a: join('why.cmpDesc', list('why.r2a', 'why.r3a', 'why.r4a', 'why.r5a')), kw: 'chatgpt|claude|gemini|why not chatgpt|difference|better than|competitors|alternative|why axion|why choose you|compare', to: 'why/', rel: 'decision features trial' },
    { id: 'industries', q: 'ind.focusTitle', a: join('ind.n1d', 'ind.c2d', 'ind.f4d', 'ind.p5d'), kw: 'industries|who is it for|supplements|supplement brand|cosmetics brand|skincare|beauty|food brand|beverages|pharma|pharmaceuticals|medicine|which industries', to: 'industries/', rel: 'content other frameworks' },
    { id: 'company', q: 'about.title', a: 'about.desc', kw: 'company|about axion|where are you based|where are you located|located|location|office|address|ajman|uae company|your company|dubai office', to: 'about/', rel: 'founder partners contact' },
    { id: 'founder', q: 'nav.founder', a: join(() => `${tx('about.founderName')}, ${tx('about.founderTitle')}`), kw: 'founder|ceo|owner|who founded|who runs|who owns|anastasiia bolotna|leadership|management', to: 'founder/', rel: 'company partners contact' },
    { id: 'partners', q: 'nav.partners', a: 'page.partnersDesc', kw: 'partner|partnership|reseller|resell|agency|consultant|referral|laboratory', to: 'partners/', rel: 'investors company contact' },
    { id: 'investors', q: 'nav.investors', a: 'inv.desc', kw: 'invest|investor|investment|funding|seed|venture|pitch deck', to: 'partners/', rel: 'partners founder contact' },
    { id: 'contact', q: 'nav.contact', a: join('contact.desc', 'contact.reply', () => EMAIL), kw: 'contact|email|phone|whatsapp|call|talk to a human|talk to someone|real person|speak to sales|support|get in touch|customer service|agent', to: 'contact/', rel: 'evaluate trial company' },

    // Terms and Privacy: those pages exist in English only
    ...(lang === 'en' ? [
      { id: 'refund', q: 'Can I get a refund?', a: 'Fees already paid are not refundable, except where our Terms of Service or applicable law say otherwise.', kw: 'refund|refunds|money back|get my money back|refundable', href: '/terms/', linkText: 'footer.terms', rel: 'cancel trial pay' },
      { id: 'cancel', q: 'How do I cancel?', a: 'You can stop using the service at any time. A paid plan runs until the end of the billing period you have paid for. To cancel, email info@axionast.com.', kw: 'cancel|cancel my plan|cancel subscription|stop subscription|close my account|end contract|unsubscribe|termination', href: '/terms/', linkText: 'footer.terms', rel: 'refund monthly content2' },
      { id: 'content2', q: 'Who owns the content we upload?', a: 'You keep all rights to the content, documents and guidelines you upload. We store, process and analyse them only as needed to provide and support the service for you. After your account ends, we may delete your content after a reasonable period.', kw: 'who owns our content|own our data|ownership|delete my data|data deletion|our content rights|what happens to my files|keep my files', href: '/terms/', linkText: 'footer.terms', rel: 'security privacy cancel' },
      { id: 'privacy', q: 'What does this website do with my information?', a: 'We use what you send through the contact form only to respond to your inquiry. We do not sell it or use it for advertising, and this website uses no cookies, analytics or advertising trackers. What you type to me stays in your browser.', kw: 'privacy policy|cookies|cookie|gdpr|personal information|personal data|sell my data|tracking|is this chat recorded|chat stored', href: '/privacy/', linkText: 'footer.privacy', rel: 'security content2 contact' },
      { id: 'liability', q: 'Who is responsible for the final result?', a: 'You are. Findings and suggested fixes may be incomplete or wrong, and regulations change, so please have appropriately qualified people review every result before you publish or sell a product.', kw: 'liability|liable|responsible|responsibility|who pays the fine|if you miss an error|warranty', href: '/terms/', linkText: 'footer.terms', rel: 'guarantee decision legal' },
      { id: 'law', q: 'Which law applies to the Terms?', a: 'The Terms of Service are governed by the laws of the Emirate of Ajman and the applicable federal laws of the United Arab Emirates.', kw: 'terms of service|terms and conditions|governing law|jurisdiction of the contract|court', href: '/terms/', linkText: 'footer.terms', rel: 'refund cancel company' }
    ] : []),

    { id: 'gwhat', q: 'faq.gq1', a: 'faq.ga1', kw: 'product claim meaning|define claim|what is a claim', to: 'faq/', rel: 'gnutri gcheck gcos' },
    { id: 'gnutri', q: 'faq.gq2', a: 'faq.ga2', kw: 'nutrition claim|health claim|low fat|high protein|no added sugar|source of fibre|sugar free', to: 'faq/', rel: 'gmarket gimm gcheck' },
    { id: 'gcure', q: 'faq.gq3', a: 'faq.ga3', kw: 'cure|cures|treat|treats disease|prevent disease|diabetes|cancer|medicinal claim|heal|cholesterol|blood pressure', to: 'faq/', rel: 'gimm gmarket gpenalty' },
    { id: 'gimm', q: 'faq.gq4', a: 'faq.ga4', kw: 'boost immunity|boosts immunity|immune|immunity claim|supports immunity', to: 'faq/', rel: 'gcure gmarket gcheck' },
    { id: 'gmarket', q: 'faq.gq5', a: 'faq.ga5', kw: 'approved health claims|authorised claims list|eu register|claims register|permitted claims', to: 'faq/', rel: 'gnutri gimm frameworks' },
    { id: 'gcos', q: 'faq.gq6', a: 'faq.ga6', kw: 'cosmetic claims|anti ageing|anti aging|wrinkles|whitening|skin cream claim|serum|shampoo', to: 'faq/', rel: 'gderm gnat gcheck' },
    { id: 'gderm', q: 'faq.gq7', a: 'faq.ga7', kw: 'clinically proven|dermatologically tested|dermatologist|clinical study|scientifically proven|doctor recommended', to: 'faq/', rel: 'gcos gnat gcheck' },
    { id: 'gnat', q: 'faq.gq8', a: 'faq.ga8', kw: 'natural|clean beauty|free from|organic|chemical free|paraben free|vegan|gluten free|cruelty free', to: 'faq/', rel: 'gderm gcos gcheck' },
    { id: 'gpenalty', q: 'faq.gq9', a: 'faq.ga9', kw: 'fine|fines|penalty|penalties|recall|what happens if|punishment|illegal claim|warning letter', to: 'faq/', rel: 'gcheck what trial' },
    { id: 'gcheck', q: 'faq.gq10', a: 'faq.ga10', kw: 'check my claim|check my label|review my label|is my label compliant|is my product compliant|can i say|can i write|am i allowed', to: 'faq/', rel: 'trial content evaluate' }
  ];
  function list_plan() {
    return ['starter', 'plus', 'pro'].map((p, i) =>
      `• ${tx(`price.${p}N`)}: ${tx(['price.scans100', 'price.scans200', 'price.scans500'][i])}, ${tx(['price.u3', 'price.u6', 'price.u10'][i])}`)
      .concat(`• ${tx('price.entN')}: ${tx('price.entD')}`).join('\n');
  }
  // Everyday words for the most common questions, in the other languages
  const MORE = {
    plans: { ar: 'سعر|السعر|تكلفة|كم السعر|كم التكلفة', de: 'preis|kosten|kostet|was kostet das', fr: 'prix|coût|combien ça coûte|combien', es: 'precio|costo|coste|cuánto cuesta', ru: 'цена|стоимость|сколько стоит', it: 'prezzo|costo|quanto costa', pt: 'preço|custo|quanto custa', zh: '多少钱|费用|价钱|报价', ja: '値段|費用|価格', hi: 'कीमत|दाम|लागत|कितना खर्च', ko: '가격|비용|얼마' },
    contact: { ar: 'هاتف|واتساب|موظف|اتصال', de: 'telefon|mitarbeiter|ansprechpartner', fr: 'téléphone|joindre|conseiller', es: 'teléfono|hablar con una persona|contactar', ru: 'телефон|связаться|оператор', it: 'telefono|parlare con una persona', pt: 'telefone|falar com uma pessoa', zh: '电话|人工客服|客服', ja: '電話|連絡先|担当者', hi: 'फ़ोन|संपर्क|किसी से बात', ko: '전화|연락처|상담원' },
    guarantee: { ar: 'دقة|دقيق', de: 'genauigkeit|genau|zuverlässig', fr: 'précision|fiable|fiabilité', es: 'precisión|preciso|fiable', ru: 'точность|точный|надёжный', it: 'precisione|affidabile|accurato', pt: 'precisão|preciso|fiável', zh: '准确率|准确|可靠', ja: '精度|正確', hi: 'सटीक|सटीकता|भरोसेमंद', ko: '정확도|정확한가요' }
  };
  for (const e of KB) if (MORE[e.id] && MORE[e.id][lang]) e.kw += '|' + MORE[e.id][lang];
  const BY_ID = Object.fromEntries(KB.map(e => [e.id, e]));
  const TOPICS = ['what', 'gcheck', 'plans', 'trial', 'markets', 'evaluate'];
  const question = e => tx(e.q);
  const answer = e => typeof e.a === 'function' ? e.a() : tx(e.a);

  /* ---------- Finding the right answer ---------- */
  const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const STOP = new Set(('a an the is are am was were be been do does did can could would should will shall may i we you he she it they my our your yours ours its me us them ' +
    'to of for in on at by from as and or but if so than then that this these those there here with without about into over just also any some all very much many more most ' +
    'have has had get got give want need like know tell please say show me work works what whats how why when where who which whom not no yes ok okay im ive id axion regulus mira').split(' '));
  const fold = s => String(s).normalize('NFKC').toLowerCase()
    .replace(/[\u00c0-\u024f]/g, c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    .replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/['’]/g, '');
  function stem(w) {
    if (/^[a-z]+$/.test(w)) {
      if (w.length > 5) w = w.replace(/(ations?|ings?|ies|ied|ed|es|ly|s)$/, '');
      else if (w.length > 3) w = w.replace(/([^s])s$/, '$1');
      return w.length > 4 ? w.replace(/[ey]$/, '') : w;
    }
    if (/[\u0600-\u06ff]/.test(w)) return w.length > 4 ? w.replace(/^[وفبلك]?ال/, '').replace(/(ات|ية|ها|كم|ون|ين|ة)$/, '') : w;
    if (/[\uac00-\ud7af]/.test(w)) return w.slice(0, 2);          // Korean: drop particles
    return w.length > 6 ? w.slice(0, 6) : w;
  }
  function tokens(text) {
    const out = [];
    for (const chunk of fold(text).match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+|[\p{L}\p{M}\p{N}]+/gu) || []) {
      if (CJK.test(chunk)) {
        for (let i = 0; i < chunk.length - 1; i++) {
          const pair = chunk.slice(i, i + 2);
          if (!/^[\u3040-\u309f]+$/.test(pair)) out.push(pair);   // skip purely grammatical Japanese pairs
        }
      } else if (chunk.length > 1 && !STOP.has(chunk)) out.push(stem(chunk));
    }
    return out;
  }
  const phrase = s => ' ' + (fold(s).match(/[\p{L}\p{M}\p{N}]+/gu) || []).join(' ') + ' ';

  let index = null;
  function buildIndex() {
    const seen = new Map();
    const raw = new Map();      // words as written -> stem, for spotting typos
    const note = s => { for (const w of fold(s).match(/[\p{L}\p{M}]{4,}/gu) || []) if (!CJK.test(w)) raw.set(w, stem(w)); };
    const docs = KB.map(e => {
      note(question(e)); note(t('en', e.q)); note(e.kw);
      const strong = new Set([...tokens(question(e)), ...tokens(t('en', e.q)), ...tokens(e.kw.replace(/\|/g, ' '))]);
      const weak = new Set(tokens(answer(e)));
      for (const w of new Set([...strong, ...weak])) seen.set(w, (seen.get(w) || 0) + 1);
      return { e, strong, weak, phrases: [...e.kw.split('|'), question(e), t('en', e.q)].map(phrase).filter(p => p.trim()) };
    });
    index = { docs, idf: w => /^\d+$/.test(w) || (!seen.has(w) && w.length < 4) ? .8 : Math.log(1 + docs.length / (seen.get(w) || 1)), known: w => seen.has(w), raw };
  }
  function oneTypo(a, b) {      // true when a and b differ by one edit (or two swapped letters)
    if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    let x = a.length, y = b.length; while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; }
    return (x - i <= 1 && y - i <= 1) || (x - i === 2 && y - i === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
  }
  function search(text) {
    if (!index) buildIndex();
    const { docs, idf, known, raw } = index;
    const fixed = fold(text).replace(/[\p{L}\p{M}]{6,}/gu, w => {
      if (CJK.test(w) || STOP.has(w) || known(stem(w))) return w;
      for (const k of raw.keys()) if (oneTypo(w, k)) return k;
      return w;
    });
    const q = [...new Set(tokens(fixed))];
    const total = q.reduce((s, w) => s + idf(w), 0) || 1;
    const p = phrase(fixed);
    return docs.map(d => {
      let score = 0, strong = 0, bonus = 0;
      for (const w of q) {
        if (d.strong.has(w)) { score += idf(w); strong++; } else if (d.weak.has(w)) score += idf(w) * .35;
      }
      for (const ph of d.phrases) if (p.includes(ph)) bonus = Math.max(bonus, 1 + ph.trim().split(' ').length);
      return { e: d.e, cover: score / total, strong, bonus, rank: score + bonus * 1.5 };
    }).sort((a, b) => b.rank - a.rank);
  }
  // -> {hits:[entry, ...]} sure; {maybe:[...]} not sure; {} no idea
  function find(text) {
    const r = search(text).filter(x => x.rank > 0);
    if (!r.length) return {};
    const sure = x => x.bonus >= 4 || (x.bonus >= 2 && x.cover >= .3) || (x.strong > 1 && x.cover >= .4) || (x.strong && x.cover >= .5);
    if (sure(r[0])) {
      const second = r[1] && r[1].bonus > 0 && r[0].bonus > 0 && /\b(and|also|plus|und|et|y|e)\b|[?؟？].+[?؟？]|،|,/i.test(text) && r[1].cover >= .3 ? [r[1].e] : [];
      return { hits: [r[0].e, ...second] };
    }
    const maybe = r.filter(x => x.strong || x.bonus).slice(0, 3).map(x => x.e);
    return maybe.length ? { maybe } : {};
  }

  const HELLO = /^\s*(hi+|hello|hey+|good (morning|afternoon|evening)|salam|as+alamu? ?alaikum|namaste|hallo|guten (tag|morgen)|bonjour|salut|hola|buenos d[ií]as|привет|здравствуйте|مرحبا|مرحبًا|السلام عليكم|اهلا|أهلا|ciao|buongiorno|ol[aá]|你好|您好|こんにちは|नमस्ते|안녕하세요)[\s!.,،。！]*(mira|there)?[\s!.,。！]*$/i;
  const THANKS = /^\s*(ok(ay)?[ ,]*)?(thanks?( you)?( so much| a lot)?|thx|great|perfect|danke( schön)?|merci( beaucoup)?|gracias|спасибо|شكرا|شكرًا|grazie|obrigad[oa]|谢谢|ありがとう(ございます)?|धन्यवाद|शुक्रिया|감사합니다)[\s!.,،。！]*$/i;
  const BYE = /^\s*(bye+|goodbye|see you|tschüss|au revoir|adi[oó]s|пока|до свидания|مع السلامة|arrivederci|tchau|再见|さようなら|अलविदा|안녕히 계세요)[\s!.,。！]*$/i;

  /* ---------- Showing messages ---------- */
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const FACE = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 4.5 25.5 8v7.2c0 6-3.9 10.2-9.5 12.3-5.6-2.1-9.5-6.3-9.5-12.3V8L16 4.5Z" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/><path d="m11.700 15.900 3.100 3.100 5.700-6" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const face = () => { const n = el('span', 'mira-face'); n.innerHTML = FACE; return n; };
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false, round = 0;

  // Text only, never HTML: visitors' words can't inject markup
  function fill(node, text) {
    for (const block of String(text).split(/\n{2,}/)) {
      const p = el('p');
      block.split('\n').forEach((line, i) => {
        if (i) p.append(el('br'));
        line.split(/(\*\*[^*]+\*\*|[\w.+-]+@[\w-]+\.[\w.]*\w|https:\/\/(?:ai\.)?axionast\.com[\w\-./#]*)/).forEach(part => {
          if (/^\*\*.+\*\*$/.test(part)) p.append(el('strong', '', part.slice(2, -2)));
          else if (/^[\w.+-]+@/.test(part)) { const a = el('a', '', part); a.href = 'mailto:' + part; p.append(a); }
          else if (part.startsWith('https://')) { const a = el('a', '', part.replace('https://', '')); a.href = part; p.append(a); }
          else p.append(part);
        });
      });
      node.append(p);
    }
  }
  function say(who, text) {
    const row = el('div', `mira-row mira-${who}`);
    if (who === 'bot') row.append(face());
    const bubble = el('div', 'mira-bubble');
    bubble.dir = who === 'bot' ? document.documentElement.dir || 'ltr' : 'auto';
    fill(bubble, text);
    row.append(bubble);
    log.append(row);
    return { row, bubble };
  }
  function action(label, href, main) {
    const a = el('a', main ? 'mira-link mira-main' : 'mira-link', label);
    a.href = href;
    if (/^https:/.test(href) || href === '/terms/' || href === '/privacy/') { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function chips(title, entries) {
    const box = el('div', 'mira-more');
    box.append(el('div', 'mira-label', title));
    for (const e of entries) { const b = el('button', 'mira-chip', question(e)); b.type = 'button'; b.dataset.topic = e.id; box.append(b); }
    log.append(box);
  }
  // Bring the start of the newest answer into view, so long answers read from the top
  const show = node => { log.scrollTo({ top: node.offsetTop - 14, behavior: reduced ? 'auto' : 'smooth' }); };

  function typing() {
    const { row, bubble } = say('bot', '');
    bubble.classList.add('mira-typing');
    bubble.replaceChildren(el('i'), el('i'), el('i'));
    log.scrollTop = log.scrollHeight;
    return row;
  }

  function sayEntries(entries) {
    const { row, bubble } = say('bot', entries.map(answer).join('\n\n'));
    const links = el('div', 'mira-links');
    for (const e of entries) {
      if (e.to || e.href) links.append(action(tx(e.linkText || 'home.more'), e.href || home + e.to, links.childElementCount === 0));
    }
    if (links.childElementCount) bubble.append(links);
    const ids = new Set(entries.map(e => e.id));
    chips(ui.related, entries[0].rel.split(' ').filter(id => !ids.has(id)).slice(0, 3).map(id => BY_ID[id]));
    return row;
  }
  function sayUnknown(text) {
    const { row, bubble } = say('bot', ui.unknown);
    const links = el('div', 'mira-links');
    links.append(action(ui.email, `mailto:${EMAIL}?subject=${encodeURIComponent(ui.subject)}&body=${encodeURIComponent(text)}`, true), action(ui.contact, home + 'contact/'));
    bubble.append(links);
    return row;
  }
  function builtIn(text) {
    if (HELLO.test(text)) { const { row } = say('bot', `${ui.hello}. ${ui.intro}`); return row; }
    if (THANKS.test(text)) return say('bot', ui.thanks).row;
    if (BYE.test(text)) return say('bot', ui.bye).row;
    const r = find(text);
    if (r.hits) return sayEntries(r.hits);
    if (r.maybe) { const { row } = say('bot', ui.unsure); row.classList.add('mira-ask'); chips(ui.popular, r.maybe); log.lastChild.firstChild.remove(); sayUnknownLink(text); return row; }
    return sayUnknown(text);
  }
  function sayUnknownLink(text) {
    const a = action(ui.email, `mailto:${EMAIL}?subject=${encodeURIComponent(ui.subject)}&body=${encodeURIComponent(text)}`);
    a.classList.add('mira-quiet');
    log.lastChild.append(a);
  }

  function reply(text, entry) {
    busy = true; form.classList.add('mira-busy');
    const mine = round, wait = typing();
    setTimeout(() => {
      if (mine !== round) return;             // the visitor started again meanwhile
      wait.remove();
      const row = entry ? sayEntries([entry]) : builtIn(text);
      show(row.previousElementSibling || row);
      busy = false; form.classList.remove('mira-busy');
    }, reduced ? 0 : 450);
  }
  function ask(text, entry) {
    if (busy) return;
    const start = $('miraStart');
    if (start) start.remove();
    log.querySelectorAll('.mira-more').forEach(n => n.remove());
    say('user', text);
    reply(text, entry);
  }

  /* ---------- Start screen ---------- */
  function begin() {
    round++; busy = false; form.classList.remove('mira-busy');
    log.replaceChildren();
    const start = el('div', 'mira-start'); start.id = 'miraStart';
    start.append(el('h2', '', ui.hello), el('p', '', ui.intro), el('div', 'mira-label', ui.popular));
    for (const id of TOPICS) { const b = el('button', 'mira-topic', question(BY_ID[id])); b.type = 'button'; b.dataset.topic = id; start.append(b); }
    log.append(start);
    log.scrollTop = 0;
  }

  /* ---------- Opening, closing and wiring ---------- */
  const closeBtn = $('chatClose'), restart = $('chatRestart'), teaser = $('miraTeaser');
  fab.querySelector('.mira-face').innerHTML = FACE;
  panel.querySelector('.mira-face').innerHTML = FACE;
  $('miraStatus').textContent = ui.status;
  $('miraNote').textContent = ui.note;
  closeBtn.setAttribute('aria-label', ui.close); closeBtn.title = ui.close;
  restart.setAttribute('aria-label', ui.restart); restart.title = ui.restart;
  fab.setAttribute('aria-label', ui.open);
  panel.setAttribute('aria-label', 'Mira');
  input.setAttribute('aria-label', tx('chat.placeholder'));

  const isOpen = () => !panel.classList.contains('hidden');
  function open() {
    panel.classList.remove('hidden');
    $('chatWidget').classList.add('mira-open');
    fab.setAttribute('aria-expanded', 'true');
    if (teaser) teaser.remove();
    if (!log.childElementCount) begin();
    // On phones, focusing would pop up the keyboard straight away
    if (matchMedia('(min-width: 768px)').matches) input.focus();
  }
  function close() {
    panel.classList.add('hidden');
    $('chatWidget').classList.remove('mira-open');
    fab.setAttribute('aria-expanded', 'false');
    fab.focus({ preventScroll: true });
  }
  fab.addEventListener('click', () => isOpen() ? close() : open());
  closeBtn.addEventListener('click', close);
  restart.addEventListener('click', () => { begin(); input.focus({ preventScroll: true }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(); });
  log.addEventListener('click', e => {
    const b = e.target.closest('[data-topic]');
    if (b) ask(b.textContent, BY_ID[b.dataset.topic]);
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = '';
    ask(text);
  });

  // A short invitation next to the button, once per page view, on the homepage on wider screens
  if (teaser) {
    teaser.firstElementChild.textContent = ui.teaser;
    teaser.lastElementChild.setAttribute('aria-label', ui.close);
    teaser.firstElementChild.addEventListener('click', open);
    teaser.lastElementChild.addEventListener('click', () => teaser.remove());
    if (document.documentElement.dataset.page || !matchMedia('(min-width: 768px)').matches) teaser.remove();
    else setTimeout(() => { if (teaser.isConnected) teaser.classList.add('is-on'); }, 6000);
  }

  window.__miraFind = find;   // used by tools/test_mira.py
})();
