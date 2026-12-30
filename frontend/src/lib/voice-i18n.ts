import type { SupportedLocale } from './i18n';

export const VOICE_TRANSLATIONS: Record<SupportedLocale, Record<string, string>> = {
  en: {
    'voice.micStart': 'Start voice input',
    'voice.micStop': 'Stop voice input',
    'voice.listening': 'Listening... Speak naturally, then review or send.',
    'voice.requesting': 'Requesting microphone access...',
    'voice.unsupported': 'Voice input unavailable',
    'voice.mute': 'Mute voice responses',
    'voice.unmute': 'Enable voice responses',
    'voice.mutedLabel': 'Muted',
    'voice.unmutedLabel': 'Voice On',
    'voice.play': 'Listen',
    'voice.pause': 'Pause',
    'voice.resume': 'Resume',
    'voice.stop': 'Stop',
    'voice.speaking': 'Speaking response...',
    'voice.paused': 'Speech paused',
    'voice.badge': 'Voice',
    'voice.error.permission':
      'Microphone access was denied. Please allow microphone permission in your browser settings.',
    'voice.error.noSpeech':
      'No speech was detected. Please try speaking again closer to the microphone.',
    'voice.error.noMic':
      'No microphone was found. Please check your audio input device.',
    'voice.error.network':
      'Speech recognition encountered a network error. Please check your connection.',
    'voice.error.generic':
      'Could not complete voice transcription. You can type your question directly.',
    'voice.error.unsupported':
      'Voice input is not supported in this browser. Please use Chrome, Edge, or Safari, or type your question.',
    'voice.error.timeout':
      'Microphone did not respond in time. Please check browser mic permissions or try again.',
    'voice.error.langUnsupported':
      'Speech recognition for this language is not available in your current browser.',
    'voice.languageLabel': 'Voice & chat language',
    'voice.languageSwitched':
      'Switched to English. Both voice input and spoken responses are now in English. How can I help you?',
    'chat.newConversation': 'New Chat',
    'chat.history': 'Conversation History',
    'chat.noHistory': 'No saved conversations yet.',
    'chat.deleteConversation': 'Delete conversation',
  },
  hi: {
    'voice.micStart': 'वॉइस इनपुट शुरू करें',
    'voice.micStop': 'वॉइस इनपुट रोकें',
    'voice.listening': 'सुन रहे हैं... स्वाभाविक रूप से बोलें, फिर जांचें या भेजें।',
    'voice.requesting': 'माइक्रोफ़ोन अनुमति का अनुरोध...',
    'voice.unsupported': 'वॉइस इनपुट उपलब्ध नहीं',
    'voice.mute': 'वॉइस उत्तर म्यूट करें',
    'voice.unmute': 'वॉइस उत्तर चालू करें',
    'voice.mutedLabel': 'म्यूट',
    'voice.unmutedLabel': 'वॉइस चालू',
    'voice.play': 'सुनें',
    'voice.pause': 'रोकें',
    'voice.resume': 'जारी रखें',
    'voice.stop': 'बंद करें',
    'voice.speaking': 'उत्तर पढ़ा जा रहा है...',
    'voice.paused': 'आवाज़ रुकी हुई है',
    'voice.badge': 'वॉइस',
    'voice.error.permission':
      'माइक्रोफ़ोन की अनुमति अस्वीकृत है। कृपया ब्राउज़र सेटिंग्स में माइक्रोफ़ोन की अनुमति दें।',
    'voice.error.noSpeech':
      'कोई आवाज़ नहीं मिली। कृपया माइक्रोफ़ोन के पास फिर से बोलें।',
    'voice.error.noMic':
      'कोई माइक्रोफ़ोन नहीं मिला। कृपया अपना ऑडियो डिवाइस जांचें।',
    'voice.error.network':
      'वॉइस पहचान में नेटवर्क त्रुटि हुई। कृपया अपना कनेक्शन जांचें।',
    'voice.error.generic':
      'वॉइस ट्रांसक्रिप्शन पूरा नहीं हो सका। आप अपना प्रश्न टाइप कर सकते हैं।',
    'voice.error.unsupported':
      'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया Chrome, Edge या Safari का उपयोग करें या टाइप करें।',
    'voice.error.timeout':
      'माइक्रोफ़ोन ने समय पर प्रतिक्रिया नहीं दी। कृपया ब्राउज़र की माइक्रोफ़ोन अनुमति जांचें और पुनः प्रयास करें।',
    'voice.error.langUnsupported':
      'आपके वर्तमान ब्राउज़र में इस भाषा के लिए वॉइस पहचान उपलब्ध नहीं है।',
    'voice.languageLabel': 'आवाज़ और चैट भाषा',
    'voice.languageSwitched':
      'भाषा हिन्दी में बदल दी गई है। अब वॉइस इनपुट और बोलने वाले उत्तर हिन्दी में होंगे। मैं आपकी क्या सहायता कर सकता हूँ?',
    'chat.newConversation': 'नई बातचीत',
    'chat.history': 'बातचीत इतिहास',
    'chat.noHistory': 'अभी तक कोई सहेजी गई बातचीत नहीं है।',
    'chat.deleteConversation': 'बातचीत हटाएं',
  },
  kn: {
    'voice.micStart': 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಪ್ರಾರಂಭಿಸಿ',
    'voice.micStop': 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ ನಿಲ್ಲಿಸಿ',
    'voice.listening': 'ಆಲಿಸುತ್ತಿದೆ... ಸಹಜವಾಗಿ ಮಾತನಾಡಿ, ನಂತರ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಕಳುಹಿಸಿ.',
    'voice.requesting': 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ಕೇಳುತ್ತಿದೆ...',
    'voice.unsupported': 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ',
    'voice.mute': 'ಧ್ವನಿ ಉತ್ತರ ಮ್ಯೂಟ್ ಮಾಡಿ',
    'voice.unmute': 'ಧ್ವನಿ ಉತ್ತರ ಆನ್ ಮಾಡಿ',
    'voice.mutedLabel': 'ಮ್ಯೂಟ್',
    'voice.unmutedLabel': 'ಧ್ವನಿ ಆನ್',
    'voice.play': 'ಕೇಳಿ',
    'voice.pause': 'ವಿರಾಮ',
    'voice.resume': 'ಮುಂದುವರಿಸಿ',
    'voice.stop': 'ನಿಲ್ಲಿಸಿ',
    'voice.speaking': 'ಉತ್ತರವನ್ನು ಓದುತ್ತಿದೆ...',
    'voice.paused': 'ಧ್ವನಿ ವಿರಾಮಗೊಂಡಿದೆ',
    'voice.badge': 'ಧ್ವನಿ',
    'voice.error.permission':
      'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ.',
    'voice.error.noSpeech':
      'ಯಾವುದೇ ಮಾತು ಪತ್ತೆಯಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ರೊಫೋನ್ ಹತ್ತಿರ ಮತ್ತೆ ಮಾತನಾಡಿ.',
    'voice.error.noMic':
      'ಮೈಕ್ರೊಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಆಡಿಯೋ ಸಾಧನವನ್ನು ಪರಿಶೀಲಿಸಿ.',
    'voice.error.network':
      'ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಯಲ್ಲಿ ನೆಟ್‌ವರ್ಕ್ ದೋಷ ಉಂಟಾಗಿದೆ.',
    'voice.error.generic':
      'ಧ್ವನಿ ಲಿಪ್ಯಂತರ ಪೂರ್ಣಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    'voice.error.unsupported':
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. Chrome, Edge ಅಥವಾ Safari ಬಳಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    'voice.error.timeout':
      'ಮೈಕ್ರೊಫೋನ್ ಸಮಯಕ್ಕೆ ಪ್ರತಿಕ್ರಿಯಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ಮೈಕ್ ಅನುಮತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    'voice.error.langUnsupported':
      'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಈ ಭಾಷೆಯ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ.',
    'voice.languageLabel': 'ಧ್ವನಿ ಮತ್ತು ಚಾಟ್ ಭಾಷೆ',
    'voice.languageSwitched':
      'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ. ಈಗ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಮತ್ತು ಉತ್ತರಗಳು ಕನ್ನಡದಲ್ಲಿರುತ್ತವೆ. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?',
    'chat.newConversation': 'ಹೊಸ ಸಂಭಾಷಣೆ',
    'chat.history': 'ಸಂಭಾಷಣೆ ಇತಿಹಾಸ',
    'chat.noHistory': 'ಇನ್ನೂ ಯಾವುದೇ ಉಳಿಸಿದ ಸಂಭಾಷಣೆಗಳಿಲ್ಲ.',
    'chat.deleteConversation': 'ಸಂಭಾಷಣೆ ಅಳಿಸಿ',
  },
  ta: {
    'voice.micStart': 'குரல் உள்ளீட்டைத் தொடங்கு',
    'voice.micStop': 'குரல் உள்ளீட்டை நிறுத்து',
    'voice.listening': 'கேட்கிறது... இயல்பாகப் பேசுங்கள், பின்னர் சரிபார்த்து அனுப்புங்கள்.',
    'voice.requesting': 'மைக்ரோஃபோன் அனுமதி கோருகிறது...',
    'voice.unsupported': 'குரல் உள்ளீடு இல்லை',
    'voice.mute': 'குரல் பதிலை மியூட் செய்',
    'voice.unmute': 'குரல் பதிலை இயக்கு',
    'voice.mutedLabel': 'மியூட்',
    'voice.unmutedLabel': 'குரல் ஆன்',
    'voice.play': 'கேள்',
    'voice.pause': 'இடைநிறுத்து',
    'voice.resume': 'தொடர்',
    'voice.stop': 'நிறுத்து',
    'voice.speaking': 'பதில் வாசிக்கப்படுகிறது...',
    'voice.paused': 'குரல் இடைநிறுத்தப்பட்டது',
    'voice.badge': 'குரல்',
    'voice.error.permission':
      'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் அனுமதி வழங்கவும்.',
    'voice.error.noSpeech':
      'பேச்சு எதுவும் கண்டறியப்படவில்லை. மைக்ரோஃபோனுக்கு அருகில் மீண்டும் பேசவும்.',
    'voice.error.noMic':
      'மைக்ரோஃபோன் கிடைக்கவில்லை. உங்கள் ஆடியோ சாதனத்தைச் சரிபார்க்கவும்.',
    'voice.error.network':
      'பேச்சு அங்கீகாரத்தில் நெட்வொர்க் பிழை ஏற்பட்டது.',
    'voice.error.generic':
      'குரல் எழுத்துப்பெயர்ப்பை முடிக்க முடியவில்லை. உங்கள் கேள்வியை தட்டச்சு செய்யவும்.',
    'voice.error.unsupported':
      'இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. Chrome, Edge அல்லது Safari பயன்படுத்தவும்.',
    'voice.error.timeout':
      'மைக்ரோஃபோன் நேரத்தில் பதிலளிக்கவில்லை. உலாவி மைக் அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    'voice.error.langUnsupported':
      'உங்கள் தற்போதைய உலாவியில் இந்த மொழிக்கான குரல் அங்கீகாரம் இல்லை.',
    'voice.languageLabel': 'குரல் மற்றும் உரையாடல் மொழி',
    'voice.languageSwitched':
      'தமிழ் மொழிக்கு மாற்றப்பட்டது. இனி குரல் உள்ளீடும் பதில்களும் தமிழில் இருக்கும். நான் உங்களுக்கு எப்படி உதவ முடியும்?',
    'chat.newConversation': 'புதிய உரையாடல்',
    'chat.history': 'உரையாடல் வரலாறு',
    'chat.noHistory': 'சேமிக்கப்பட்ட உரையாடல்கள் இல்லை.',
    'chat.deleteConversation': 'உரையாடலை நீக்கு',
  },
  te: {
    'voice.micStart': 'వాయిస్ ఇన్‌పుట్ ప్రారంభించండి',
    'voice.micStop': 'వాయిస్ ఇన్‌పుట్ ఆపండి',
    'voice.listening': 'వింటోంది... సహజంగా మాట్లాడండి, ఆపై సరిచూసి పంపండి.',
    'voice.requesting': 'మైక్రోఫోన్ అనుమతి కోరుతోంది...',
    'voice.unsupported': 'వాయిస్ ఇన్‌పుట్ అందుబాటులో లేదు',
    'voice.mute': 'వాయిస్ సమాధానాలను మ్యూట్ చేయండి',
    'voice.unmute': 'వాయిస్ సమాధానాలను ఆన్ చేయండి',
    'voice.mutedLabel': 'మ్యూట్',
    'voice.unmutedLabel': 'వాయిస్ ఆన్',
    'voice.play': 'వినండి',
    'voice.pause': 'పాజ్',
    'voice.resume': 'కొనసాగించు',
    'voice.stop': 'ఆపు',
    'voice.speaking': 'సమాధానం వినిపిస్తోంది...',
    'voice.paused': 'వాయిస్ పాజ్ చేయబడింది',
    'voice.badge': 'వాయిస్',
    'voice.error.permission':
      'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్ సెట్టింగ్‌లలో అనుమతించండి.',
    'voice.error.noSpeech':
      'మాట గుర్తించబడలేదు. దయచేసి మైక్రోఫోన్‌కు దగ్గరగా మళ్లీ మాట్లాడండి.',
    'voice.error.noMic':
      'మైక్రోఫోన్ కనుగొనబడలేదు. మీ ఆడియో పరికరాన్ని తనిఖీ చేయండి.',
    'voice.error.network':
      'వాయిస్ గుర్తింపులో నెట్‌వర్క్ లోపం ఏర్పడింది.',
    'voice.error.generic':
      'వాయిస్ ట్రాన్స్‌క్రిప్షన్ పూర్తి కాలేదు. దయచేసి టైప్ చేయండి.',
    'voice.error.unsupported':
      'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ పనిచేయదు. Chrome, Edge లేదా Safari ఉపయోగించండి.',
    'voice.error.timeout':
      'మైక్రోఫోన్ సమయానికి స్పందించలేదు. దయచేసి బ్రౌజర్ మైక్ అనుమతిని తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
    'voice.error.langUnsupported':
      'మీ ప్రస్తుత బ్రౌజర్‌లో ఈ భాషకు వాయిస్ గుర్తింపు అందుబాటులో లేదు.',
    'voice.languageLabel': 'వాయిస్ మరియు చాట్ భాష',
    'voice.languageSwitched':
      'తెలుగు భాషలోకి మార్చబడింది. ఇప్పుడు వాయిస్ ఇన్‌పుట్ మరియు సమాధానాలు తెలుగులో ఉంటాయి. నేను మీకు ఎలా సహాయం చేయగలను?',
    'chat.newConversation': 'కొత్త చాట్',
    'chat.history': 'సంభాషణ చరిత్ర',
    'chat.noHistory': 'సేవ్ చేసిన సంభాషణలు లేవు.',
    'chat.deleteConversation': 'సంభాషణను తొలగించండి',
  },
  mr: {
    'voice.micStart': 'व्हॉइस इनपुट सुरू करा',
    'voice.micStop': 'व्हॉइस इनपुट थांबवा',
    'voice.listening': 'ऐकत आहे... सहज बोला, नंतर तपासा किंवा पाठवा.',
    'voice.requesting': 'मायक्रोफोन परवानगी मागत आहे...',
    'voice.unsupported': 'व्हॉइस इनपुट उपलब्ध नाही',
    'voice.mute': 'व्हॉइस उत्तरे म्यूट करा',
    'voice.unmute': 'व्हॉइस उत्तरे सुरू करा',
    'voice.mutedLabel': 'म्यूट',
    'voice.unmutedLabel': 'व्हॉइस चालू',
    'voice.play': 'ऐका',
    'voice.pause': 'थांबवा',
    'voice.resume': 'पुन्हा सुरू करा',
    'voice.stop': 'बंद करा',
    'voice.speaking': 'उत्तर वाचत आहे...',
    'voice.paused': 'आवाज थांबवला आहे',
    'voice.badge': 'व्हॉइस',
    'voice.error.permission':
      'मायक्रोफोनची परवानगी नाकारली आहे. कृपया ब्राउझर सेटिंग्जमध्ये परवानगी द्या.',
    'voice.error.noSpeech':
      'आवाज ऐकू आला नाही. कृपया मायक्रोफोनजवळ पुन्हा बोला.',
    'voice.error.noMic':
      'मायक्रोफोन सापडला नाही. कृपया तुमचे ऑडिओ डिव्हाइस तपासा.',
    'voice.error.network':
      'व्हॉइस ओळखताना नेटवर्क त्रुटी आली. कृपया कनेक्शन तपासा.',
    'voice.error.generic':
      'व्हॉइस ट्रान्सक्रिप्शन पूर्ण होऊ शकले नाही. तुम्ही प्रश्न टाइप करू शकता.',
    'voice.error.unsupported':
      'या ब्राउझरमध्ये व्हॉइस इनपुट समर्थित नाही. कृपया Chrome, Edge किंवा Safari वापरा किंवा टाइप करा.',
    'voice.error.timeout':
      'मायक्रोफोनने वेळेत प्रतिसाद दिला नाही. कृपया ब्राउझरची माइक परवानगी तपासा आणि पुन्हा प्रयत्न करा.',
    'voice.error.langUnsupported':
      'तुमच्या सध्याच्या ब्राउझरमध्ये या भाषेसाठी व्हॉइस ओळख उपलब्ध नाही.',
    'voice.languageLabel': 'आवाज आणि चैट भाषा',
    'voice.languageSwitched':
      'भाषा मराठीत बदलली आहे. आता व्हॉइस इनपुट आणि बोललेली उत्तरे मराठीत असतील. मी तुम्हाला कशी मदत करू शकतो?',
    'chat.newConversation': 'नवीन संभाषण',
    'chat.history': 'संभाषण इतिहास',
    'chat.noHistory': 'अद्याप कोणतीही जतन केलेली संभाषणे नाहीत.',
    'chat.deleteConversation': 'संभाषण हटवा',
  },
};
