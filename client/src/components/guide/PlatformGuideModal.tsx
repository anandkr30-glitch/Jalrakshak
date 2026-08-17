import React, { useState } from 'react';
import { BookOpen, X, Globe, Waves, Bell, Shield, MapPin, PhoneCall, Heart, Sparkles, CheckCircle2 } from 'lucide-react';

interface GuideModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type SupportedLang = 'en' | 'hi' | 'as' | 'bn' | 'ml';

const GUIDE_CONTENT: Record<SupportedLang, {
    title: string;
    subtitle: string;
    sections: Array<{
        icon: any;
        color: string;
        title: string;
        desc: string;
        points: string[];
    }>;
}> = {
    en: {
        title: "Platform Feature Guide System",
        subtitle: "Comprehensive walkthrough of all JalRakshak flood early-warning capabilities",
        sections: [
            {
                icon: Waves,
                color: "text-sky-500 bg-sky-50 dark:bg-sky-950/50",
                title: "Live Hydrometric Risk Map & Gauges",
                desc: "Real-time regional water level monitoring and dynamic risk calculations.",
                points: [
                    "Computes weighted risk scores (0-100) based on 24h/6h rainfall, river level vs danger mark, and rate of rise.",
                    "Color-coded risk indicators: Green (Low), Amber (Medium), Orange (High), Red (Critical).",
                    "Pulls live meteorological rainfall data from Open-Meteo API every 15 minutes."
                ]
            },
            {
                icon: Bell,
                color: "text-amber-500 bg-amber-50 dark:bg-amber-950/50",
                title: "Emergency SMS Alert System",
                desc: "Automated direct warnings to registered phone numbers without requiring an account.",
                points: [
                    "Zero account gate: Anyone can sign up for free localized SMS alerts using just a phone number.",
                    "State-Transition Triggers: Alerts dispatch automatically when risk escalates to High or Critical.",
                    "Deduplication Lock: 2-hour cooldown window prevents repetitive alert spam."
                ]
            },
            {
                icon: Shield,
                color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-950/50",
                title: "Official Command Center (Admin)",
                desc: "Protected dashboard for disaster control officials to supervise and manage alerts.",
                points: [
                    "48-Hour Trend Graphs: Inspect water level curves against Central Water Commission (CWC) danger marks.",
                    "Manual Overrides: Officials can force-trigger or suppress alerts with mandatory audit reason logging.",
                    "Formula Calibration: Fine-tune rainfall, river level, and trend weights per river basin."
                ]
            },
            {
                icon: MapPin,
                color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                title: "Citizen Tracked Places & Privacy",
                desc: "Save multiple family locations without continuous background GPS tracking.",
                points: [
                    "Privacy First: Uses one-time location capture or manual district selection — no background tracking.",
                    "Track Multiple Villages: Registered citizens can save ancestral homes, workplaces, and relatives' districts.",
                    "Explicit Consent Logging: Consent timestamps are securely recorded for safety compliance."
                ]
            },
            {
                icon: PhoneCall,
                color: "text-red-500 bg-red-50 dark:bg-red-950/50",
                title: "Emergency Helplines & Shelters",
                desc: "24x7 Government emergency contacts and regional evacuation camp locator.",
                points: [
                    "National Emergency Number 112: One-tap instant emergency call button.",
                    "State Disaster Control Rooms: Direct helplines for ASDMA, KSDMA, BSDMA, OSDMA, and USDMA.",
                    "Evacuation Shelters: Displays nearest regional relief camp locations, capacities, and contacts."
                ]
            },
            {
                icon: Heart,
                color: "text-rose-500 bg-rose-50 dark:bg-rose-950/50",
                title: "Verified Relief Fund Link-Outs",
                desc: "Direct support to official government disaster trusts with zero compliance risk.",
                points: [
                    "Official Link-Out Model: Directs aid directly to PMNRF and State Chief Minister Relief Funds.",
                    "Zero Financial Intermediary: JalRakshak never handles or stores donation funds.",
                    "100% Tax-Exempt Trust Transparency."
                ]
            }
        ]
    },
    hi: {
        title: "मंच सुविधा मार्गदर्शन प्रणाली",
        subtitle: "जलरक्षक बाढ़ पूर्व चेतावनी प्रणाली की सभी सुविधाओं की विस्तृत जानकारी",
        sections: [
            {
                icon: Waves,
                color: "text-sky-500 bg-sky-50 dark:bg-sky-950/50",
                title: "लाइव जल स्तर मानचित्र और गेज",
                desc: "वास्तविक समय में क्षेत्रीय जल स्तर और बाढ़ जोखिम की गणना।",
                points: [
                    "वर्षा (24 घंटे/6 घंटे), जल स्तर और जल वृद्धि दर के आधार पर जोखिम स्कोर (0-100) की गणना।",
                    "रंग-कोडित संकेतक: हरा (कम), पीला (मध्यम), नारंगी (उच्च), लाल (गंभीर)।",
                    "ओपन-मेटियो एपीआई से हर 15 मिनट में मौसम डेटा का स्वतः अद्यतन।"
                ]
            },
            {
                icon: Bell,
                color: "text-amber-500 bg-amber-50 dark:bg-amber-950/50",
                title: "आपातकालीन एसएमएस चेतावनी प्रणाली",
                desc: "बिना किसी खाते के पंजीकृत फोन नंबरों पर स्वचालित आपातकालीन एसएमएस चेतावनी।",
                points: [
                    "खाता आवश्यक नहीं: कोई भी नागरिक केवल फोन नंबर देकर मुफ्त एसएमएस प्राप्त कर सकता है।",
                    "जोखिम बढ़ने पर एसएमएस: 'उच्च' या 'गंभीर' स्थिति पर एसएमएस स्वतः भेजा जाता है।",
                    "2 घंटे का कूलडाउन: दोहराए जाने वाले संदेशों को रोकने के लिए 2 घंटे का नियम।"
                ]
            },
            {
                icon: Shield,
                color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-950/50",
                title: "आधिकारिक नियंत्रण केंद्र (व्यवस्थापक)",
                desc: "आपदा प्रबंधन अधिकारियों के लिए सुरक्षित डैशबोर्ड।",
                points: [
                    "48 घंटे के ट्रेंड ग्राफ: केंद्रीय जल आयोग (CWC) के खतरे के निशान से जल स्तर की तुलना।",
                    "मैन्युअल ओवरराइड: अधिकारी कारण दर्ज करके अलर्ट जारी या दबा सकते हैं।",
                    "फॉर्मूला अंशांकन: नदी बेसिन के अनुसार वर्षा और जल स्तर के वजन में संशोधन।"
                ]
            },
            {
                icon: MapPin,
                color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                title: "नागरिक ट्रैक किए गए स्थान और गोपनीयता",
                desc: "बिना किसी निरंतर जीपीएस ट्रैकिंग के कई पारिवारिक स्थानों को सहेजें।",
                points: [
                    "गोपनीयता सुरक्षा: केवल एक-बार स्थान अनुमति या मैन्युअल जिला चयन।",
                    "कई गांव जोड़ें: पैतृक गांव, कार्यस्थल और रिश्तेदारों के जिले सहेजें।",
                    "सहमति लॉग: स्पष्ट सहमति समय-स्टैम्प सुरक्षित रूप से दर्ज किया जाता है।"
                ]
            },
            {
                icon: PhoneCall,
                color: "text-red-500 bg-red-50 dark:bg-red-950/50",
                title: "आपातकालीन हेल्पलाइन और राहत शिविर",
                desc: "24x7 सरकारी हेल्पलाइन और निकटतम राहत शिविरों की सूची।",
                points: [
                    "राष्ट्रीय आपातकालीन नंबर 112: एक क्लिक में तुरंत कॉल करें।",
                    "राज्य आपदा नियंत्रण कक्ष: एनडीएमए और राज्य आपदा प्राधिकरणों के नंबर।",
                    "राहत शिविर: निकटतम Evacuation केंद्रों का पता, क्षमता और संपर्क।"
                ]
            },
            {
                icon: Heart,
                color: "text-rose-500 bg-rose-50 dark:bg-rose-950/50",
                title: "सत्यापित राहत कोष",
                desc: "सरकारी आपदा राहत ट्रस्टों को सीधा योगदान।",
                points: [
                    "सरकारी लिंक-आउट मॉडल: प्रधान मंत्री राष्ट्रीय राहत कोष (PMNRF) और मुख्यमंत्री राहत कोष के सीधे लिंक।",
                    "शून्य वित्तीय जोखिम: जलरक्षक सीधे पैसे एकत्र नहीं करता है।"
                ]
            }
        ]
    },
    as: {
        title: "প্লেটফৰ্ম সেৱা নিৰ্দেশিকা",
        subtitle: "জলৰক্ষক বান প্ৰাক-সতৰ্কীকৰণ ব্যৱস্থাৰ সকলো সুবিধাৰ বিৱৰণ",
        sections: [
            {
                icon: Waves,
                color: "text-sky-500 bg-sky-50 dark:bg-sky-950/50",
                title: "জলস্তৰ মানচিত্ৰ আৰু গেজ",
                desc: "ব্ৰহ্মপুত্ৰ আৰু নদীসমূহৰ জলস্তৰৰ সজীৱ তথ্য আৰু বান ৰিস্ক গণনা।",
                points: [
                    "বৰষুণ আৰু নদীৰ জলস্তৰৰ ওপৰত ভিত্তি কৰি ৰিস্ক স্কোৰ (০-১০০) গণনা।",
                    "ৰং-সংকেত: সেউজীয়া (কম), হালধীয়া (মজলীয়া), কমলা (উচ্চ), ৰঙা (জৰুৰী)।"
                ]
            },
            {
                icon: Bell,
                color: "text-amber-500 bg-amber-50 dark:bg-amber-950/50",
                title: "জৰুৰীকালীন SMS সতৰ্কবাৰ্তা",
                desc: "অকাউণ্ট নোহোৱাকৈ মোবাইল নম্বৰত বান সতৰ্কবাৰ্তা লাভ কৰক।",
                points: [
                    "বিনামূলীয়া সেৱা: কেৱল ফোন নম্বৰ আৰু জিলা বাছি লৈ SMS পাব পাৰি।",
                    "বিপদৰ সময়ত SMS: ৰিস্ক বেছি হ'লে স্বয়ংক্ৰিয়ভাৱে SMS প্ৰেৰণ।"
                ]
            },
            {
                icon: Shield,
                color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-950/50",
                title: "চৰকাৰী নিয়ন্ত্ৰণ কেন্দ্ৰ (Admin)",
                desc: "বিপদ পৰিচালনা বিষয়াৰ বাবে বিশেষ ডেশ্ববৰ্ড।",
                points: [
                    "৪৮ ঘণ্টাৰ গ্ৰাফ: CWC বিপদসীমাৰ লগত জলস্তৰৰ তুলনা।",
                    "ম্যানুৱেল নিয়ন্ত্ৰণ: জৰুৰী অৱস্থাত অফিচিয়েল কাৰণ দৰ্শাই এলেৰ্ট জাৰি।"
                ]
            },
            {
                icon: MapPin,
                color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                title: "সুৰক্ষিত স্থানসমূহ (Citizen)",
                desc: "নিজৰ গাঁও, ঘৰ আৰু কৰ্মস্থান সংৰক্ষণ কৰক।",
                points: [
                    "গোপনীয়তা সুৰক্ষা: কোনো ব্যাকগ্ৰাউণ্ড GPS ট্ৰেকিং কৰা নহয়।",
                    "একাধিক স্থান: নিজৰ গাঁও আৰু আত্মীয়ৰ জিলা বাছি ৰাখিব পাৰি।"
                ]
            },
            {
                icon: PhoneCall,
                color: "text-red-500 bg-red-50 dark:bg-red-950/50",
                title: "জৰুৰীকালীন হেল্পলাইন আৰু আশ্ৰয় শিবিৰ",
                desc: "২৪x৭ চৰকাৰী নিয়ন্ত্ৰণ কক্ষ আৰু ৰাণিং শিবিৰৰ তথ্য।",
                points: [
                    "জাতীয় জৰুৰী নম্বৰ ১১২: এসিটা টিপিয়েই ডায়েল কৰক।",
                    "ASDMA কন্ট্ৰোল ৰূম আৰু ওচৰৰ আশ্ৰয় শিবিৰৰ ঠিকনা।"
                ]
            },
            {
                icon: Heart,
                color: "text-rose-500 bg-rose-50 dark:bg-rose-950/50",
                title: "চৰকাৰী সাহায্য পুঁজিলৈ সাহায্য",
                desc: "মুখ্যমন্ত্ৰী সাহায্য পুঁজি আৰু PMNRF লৈ পোনপটীয়া সাহায্য।",
                points: [
                    "পোনপটীয়া লিংক: চৰকাৰী অফিচিয়েল ট্ৰাষ্টলৈ সাহাৰ্য।",
                    "সম্পূৰ্ণ স্বচ্ছতা: জলৰক্ষকে নিজে টকা সংগ্ৰহ নকৰে।"
                ]
            }
        ]
    },
    bn: {
        title: "প্ল্যাটফর্ম ফিচার গাইড সিস্টেম",
        subtitle: "জলরক্ষক বন্যা পূর্বাভাস ও সতর্কতা ব্যবস্থার সমস্ত ফিচারের নির্দেশিকা",
        sections: [
            {
                icon: Waves,
                color: "text-sky-500 bg-sky-50 dark:bg-sky-950/50",
                title: "লাইভ জলস্তর মানচিত্র ও গেজ",
                desc: "রিয়েল-টাইমে নদীর জলস্তর এবং বন্যার ঝুঁকির হিসাব।",
                points: [
                    "বৃষ্টিপাত এবং নদীর জলস্তরের ওপর ভিত্তি করে ঝুঁকি স্কোর (০-১০০) তৈরি।",
                    "রঙিন সঙ্কেত: সবুজ (কম), হলুদ (মাঝারি), কমলা (উচ্চ), লাল (গুরুতর)।"
                ]
            },
            {
                icon: Bell,
                color: "text-amber-500 bg-amber-50 dark:bg-amber-950/50",
                title: "জরুরি এসএমএস সতর্কতা ব্যবস্থা",
                desc: "অ্যাকাউন্ট ছাড়াই মোবাইল নম্বরে সরাসরি বন্যার সতর্কবার্তা।",
                points: [
                    "বিনামূল্যে রেজিস্টার করুন: শুধু ফোন নম্বর এবং জেলা বেছে সতর্কবার্তা পান।",
                    "স্বয়ংক্রিয় এসএমএস: ঝুঁকি বাড়লেই তৎক্ষণাৎ মোবাইলে অ্যালার্ট আসবে।"
                ]
            },
            {
                icon: Shield,
                color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-950/50",
                title: "অফিসিয়াল কমান্ড সেন্টার (Admin)",
                desc: "দুর্যোগ ব্যবস্থাপনা কর্মকর্তাদের জন্য সংরক্ষিত ড্যাশবোর্ড।",
                points: [
                    "৪৮ ঘণ্টার ট্রেন্ড গ্রাফ: CWC বিপদসীমার সাথে জলস্তরের তুলনা।",
                    "ম্যানুয়াল ওভাররাইড: কারণ উল্লেখ করে বিশেষ অ্যালার্ট জারি করা।"
                ]
            },
            {
                icon: MapPin,
                color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                title: "নাগরিক ট্র্যাকিং স্থান ও গোপনীয়তা",
                desc: "জিপিএস ট্র্যাকিং ছাড়াই নিজের গ্রাম ও কর্মস্থল সেভ করে রাখুন।",
                points: [
                    "গোপনীয়তা রক্ষা: ব্যাকগ্রাউন্ডে জিও-লোকেশন ট্র্যাকিং করা হয় না।",
                    "একাধিক স্থান যোগ: নিজের গ্রাম ও পরিবারের অন্যান্য জেলা যুক্ত করুন।"
                ]
            },
            {
                icon: PhoneCall,
                color: "text-red-500 bg-red-50 dark:bg-red-950/50",
                title: "জরুরি হেল্পলাইন ও আশ্রয় কেন্দ্র",
                desc: "২৪x৭ সরকারি কন্ট্রোল রুম এবং নিকটস্থ ত্রাণ শিবিরের সন্ধান।",
                points: [
                    "জাতীয় জরুরি নম্বর ১১২: এক ক্লিকে কল করার ব্যবস্থা।",
                    "দুর্যোগ মোকাবিলা কেন্দ্র ও নিকটস্থ আশ্রয় কেন্দ্রের বিবরণ।"
                ]
            },
            {
                icon: Heart,
                color: "text-rose-500 bg-rose-50 dark:bg-rose-950/50",
                title: "সরকারি ত্রাণ তহবিল",
                desc: "প্রধানমন্ত্রীর জাতীয় ত্রাণ তহবিল ও মুখ্যমন্ত্রীর তহবিলে সাহায্য।",
                points: [
                    "সরাসরি পোর্টাল লিংক: সরকারি ট্রাস্টে সরাসরি অনুদান।"
                ]
            }
        ]
    },
    ml: {
        title: "പ്ലാറ്റ്ഫോം ഫീച്ചർ ഗൈഡ് സിസ്റ്റം",
        subtitle: "ജൽ രക്ഷക് പ്രളയ മുന്നറിയിപ്പ് സംവിധാനത്തിന്റെ വിവരണം",
        sections: [
            {
                icon: Waves,
                color: "text-sky-500 bg-sky-50 dark:bg-sky-950/50",
                title: "ലൈവ് ജലനിരപ്പ് മാപ്പും ഗേജുകളും",
                desc: "പെരിയാർ തുടങ്ങിയ നദികളിലെ തത്സമയ ജലനിരപ്പ് പരിശോധന.",
                points: [
                    "മഴയുടെ അളവും ജലനിരപ്പും അടിസ്ഥാനമാക്കി റിസ്ക് സ്കോർ (0-100).",
                    "നിറങ്ങൾ: പച്ച (കുറഞ്ഞത്), മഞ്ഞ (ഇടത്തരം), ഓറഞ്ച് (ഉയർന്നത്), ചുവപ്പ് (അതിതീവ്രം)."
                ]
            },
            {
                icon: Bell,
                color: "text-amber-500 bg-amber-50 dark:bg-amber-950/50",
                title: "അടിയന്തര SMS മുന്നറിയിപ്പ്",
                desc: "അക്കൗണ്ട് ഇല്ലാതെ തന്നെ ഫോൺ നമ്പറിലേക്ക് സൗജന്യ SMS സുരക്ഷാ സന്ദേശങ്ങൾ.",
                points: [
                    "ഫോൺ നമ്പർ നൽകി സൗജന്യമായി രജിസ്റ്റർ ചെയ്യാം.",
                    "അപകടസാധ്യത കൂടിയാൽ ഉടനടി SMS മുന്നറിയിപ്പ് ലഭിക്കും."
                ]
            },
            {
                icon: Shield,
                color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-950/50",
                title: "ഔദ്യോഗിക കൺട്രോൾ റൂം (Admin)",
                desc: "ദുരന്തനിവാരണ ഉദ്യോഗസ്ഥർക്കുള്ള കമാൻഡ് സെന്റർ.",
                points: [
                    "48 മണിക്കൂർ ട്രെൻഡ് ഗ്രാഫുകൾ: അപകടരേഖയുമായുള്ള താരതമ്യം.",
                    "മാനുവൽ ഓവർറൈഡ്: പ്രത്യേക അടിയന്തര സാഹചര്യങ്ങളിൽ മുന്നറിയിപ്പ് നൽകാം."
                ]
            },
            {
                icon: MapPin,
                color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                title: "രക്ഷിത പ്രദേശങ്ങൾ (Citizen)",
                desc: "തുടർച്ചയായ GPS ട്രാക്കിംഗ് ഇല്ലാതെ സ്വന്തം ഗ്രാമങ്ങൾ സേവ് ചെയ്യാം.",
                points: [
                    "സ്വകാര്യത സംരക്ഷണം: പശ്ചാത്തല GPS ട്രാക്കിംഗ് ഇല്ല.",
                    "കുടുംബ ഗ്രാമങ്ങളും ജോലിസ്ഥലങ്ങളും സേവ് ചെയ്യാം."
                ]
            },
            {
                icon: PhoneCall,
                color: "text-red-500 bg-red-50 dark:bg-red-950/50",
                title: "അടിയന്തര ഹെൽപ്പ് ലൈനുകളും ക്യാമ്പുകളും",
                desc: "KSDMA ഹെൽപ്പ് ലൈനുകളും ദുരിതാശ്വാസ ക്യാമ്പുകളും.",
                points: [
                    "ദേശീയ അടിയന്തര നമ്പർ 112: നേരിട്ട് വിളിക്കാം.",
                    "അടുത്തുള്ള ദുരിതാശ്വാസ ക്യാമ്പുകളുടെ വിവരങ്ങൾ."
                ]
            },
            {
                icon: Heart,
                color: "text-rose-500 bg-rose-50 dark:bg-rose-950/50",
                title: "മുഖ്യമന്ത്രിയുടെ ദുരിതാശ്വാസ നിധി (CMDRF)",
                desc: "സർക്കാർ നിധിയിലേക്ക് നേരിട്ട് സംഭാവന നൽകാം.",
                points: [
                    "CMDRF പോർട്ടലിലേക്ക് നേരിട്ടുള്ള ലിങ്ക്."
                ]
            }
        ]
    }
};

export const PlatformGuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
    const [selectedLang, setSelectedLang] = useState<SupportedLang>('en');

    if (!isOpen) return null;

    const content = GUIDE_CONTENT[selectedLang];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-md overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-4xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 relative my-8 animate-in fade-in zoom-in-95 duration-200">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X className="w-6 h-6" />
                </button>

                {/* Top Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center space-x-3">
                        <div className="p-3 bg-brand-cyan/10 text-brand-cyan rounded-2xl">
                            <BookOpen className="w-7 h-7" />
                        </div>
                        <div>
                            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-brand-cyan uppercase tracking-wider mb-0.5">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Interactive User Guide</span>
                            </div>
                            <h2 className="text-xl md:text-2xl font-bold">{content.title}</h2>
                        </div>
                    </div>

                    {/* Language Selector Bar */}
                    <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                        <Globe className="w-4 h-4 text-slate-400 ml-2" />
                        {(['en', 'hi', 'as', 'bn', 'ml'] as SupportedLang[]).map((lang) => (
                            <button
                                key={lang}
                                onClick={() => setSelectedLang(lang)}
                                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                                    selectedLang === lang
                                        ? 'bg-brand-navy text-white dark:bg-brand-cyan dark:text-brand-navy shadow-sm'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                {lang === 'en' ? 'English' :
                                 lang === 'hi' ? 'हिंदी' :
                                 lang === 'as' ? 'অসমীয়া' :
                                 lang === 'bn' ? 'বাংলা' : 'മലയാളം'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Subtitle */}
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-4 font-medium">
                    {content.subtitle}
                </p>

                {/* Feature Sections Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 max-h-[60vh] overflow-y-auto pr-2">
                    {content.sections.map((sec, idx) => {
                        const Icon = sec.icon;
                        return (
                            <div key={idx} className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-brand-cyan/40 transition-all space-y-3">
                                <div className="flex items-center space-x-3">
                                    <div className={`p-2.5 rounded-xl ${sec.color}`}>
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-base font-bold">{sec.title}</h3>
                                </div>

                                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                                    {sec.desc}
                                </p>

                                <ul className="space-y-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                                    {sec.points.map((pt, pIdx) => (
                                        <li key={pIdx} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start space-x-2 leading-tight">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                            <span>{pt}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>

                {/* Footer Action */}
                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-medium">
                        JalRakshak Multilingual Safety Guide System • 2026
                    </span>
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy font-bold text-xs rounded-xl shadow transition-colors"
                    >
                        Close Guide
                    </button>
                </div>

            </div>
        </div>
    );
};
