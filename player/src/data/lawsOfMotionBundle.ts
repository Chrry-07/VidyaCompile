import type { BundlePackage } from '../types/bundle'

// Demo bundle aligned strictly with ../schema/bundle.schema.json
// and glossary terms from ../samples/glossary_hi.json
export const LAWS_OF_MOTION_BUNDLE: BundlePackage = {
  manifest: {
    bundle_id: 'ncert-phy-11-ch04-laws-of-motion',
    schema_version: '2.0.0',
    chapter_title: 'Laws of Motion (गति के नियम)',
    subject: 'Physics',
    language: 'hi',
    created_at: '2026-12-30T10:00:00Z',
    byoc_notice:
      'Compiled via Bring-Your-Own-Content (BYOC). Contains original transformative explanations, parametric diagrams, and practice items; no raw copyrighted textbook pages.',
    source_attribution:
      'Aligned with NCERT Class 11 Physics — Chapter 4: Laws of Motion (built-in sample bundle)',
    glossary: [
      {
        term_en: 'Inertia',
        meaning_hi:
          'किसी वस्तु की वह प्रवृत्ति जिससे वह अपनी rest या uniform motion की अवस्था को खुद से नहीं बदलती।',
        phonetic_en: 'in-ER-shuh',
        phonetic_hi: 'इनर्शिया',
        audio_path: 'audio/glossary_inertia.mp3',
      },
      {
        term_en: 'Force',
        meaning_hi:
          'वह push या pull जो किसी वस्तु की गति या दिशा को बदलने की कोशिश करता है।',
        phonetic_en: 'fawrs',
        phonetic_hi: 'फ़ोर्स',
        audio_path: 'audio/glossary_force.mp3',
      },
      {
        term_en: 'Net Force',
        meaning_hi:
          'किसी वस्तु पर लग रहे सभी forces का vector sum (कुल प्रभावी बल)।',
        phonetic_en: 'net fawrs',
        phonetic_hi: 'नेट फ़ोर्स',
        audio_path: 'audio/glossary_net_force.mp3',
      },
      {
        term_en: 'Momentum',
        meaning_hi:
          'किसी चलती हुई वस्तु के mass और velocity का गुणनफल (p = m × v)।',
        phonetic_en: 'moh-MEN-tuhm',
        phonetic_hi: 'मोमेंटम',
        audio_path: 'audio/glossary_momentum.mp3',
      },
      {
        term_en: 'Acceleration',
        meaning_hi: 'समय के साथ velocity में होने वाले बदलाव की दर।',
        phonetic_en: 'ak-sel-uh-RAY-shuhn',
        phonetic_hi: 'एक्सेलरेशन',
        audio_path: 'audio/glossary_acceleration.mp3',
      },
      {
        term_en: 'Impulse',
        meaning_hi:
          'कम समय के लिए लगा बड़ा force, जो momentum में कुल बदलाव (F × Δt) के बराबर होता है।',
        phonetic_en: 'IM-puhls',
        phonetic_hi: 'इम्पल्स',
        audio_path: 'audio/glossary_impulse.mp3',
      },
      {
        term_en: 'Friction',
        meaning_hi:
          'दो सतहों के बीच लगने वाला वह force जो उनकी relative motion का विरोध करता है।',
        phonetic_en: 'FRIK-shuhn',
        phonetic_hi: 'फ़्रिक्शन',
        audio_path: 'audio/glossary_friction.mp3',
      },
      {
        term_en: 'Normal Reaction',
        meaning_hi:
          'किसी सतह द्वारा वस्तु पर ठीक 90° (लंबवत) ऊपर की ओर लगाया जाने वाला संपर्क force।',
        phonetic_en: 'NAWR-muhl ree-AK-shuhn',
        phonetic_hi: 'नॉर्मल रिएक्शन',
        audio_path: 'audio/glossary_normal_reaction.mp3',
      },
      {
        term_en: 'Tension',
        meaning_hi:
          'किसी खिंची हुई रस्सी या धागे के अंदर लगने वाला खिंचाव (pulling force)।',
        phonetic_en: 'TEN-shuhn',
        phonetic_hi: 'टेंशन',
        audio_path: 'audio/glossary_tension.mp3',
      },
      {
        term_en: 'Equilibrium',
        meaning_hi:
          'वह अवस्था जब वस्तु पर लगने वाला कुल Net Force शून्य (0) हो।',
        phonetic_en: 'ee-kwuh-LIB-ree-uhm',
        phonetic_hi: 'इक्विलिब्रियम',
        audio_path: 'audio/glossary_equilibrium.mp3',
      },
      {
        term_en: 'Uniform Velocity',
        meaning_hi:
          'जब कोई वस्तु सीधी रेखा में एक समान speed और दिशा के साथ बिना रुके चलती रहे।',
        phonetic_en: 'YOO-nuh-fawrm vuh-LOS-i-tee',
        phonetic_hi: 'यूनिफ़ॉर्म वेलोसिटी',
        audio_path: 'audio/glossary_uniform_velocity.mp3',
      },
      {
        term_en: 'External Force',
        meaning_hi:
          'वस्तु के बाहर से किसी अन्य वस्तु या माध्यम द्वारा लगाया गया force।',
        phonetic_en: 'ik-STUR-nuhl fawrs',
        phonetic_hi: 'एक्सटर्नल फ़ोर्स',
        audio_path: 'audio/glossary_external_force.mp3',
      },
    ],
  },
  lessons: {
    prerequisites: {
      routing_threshold: 2,
      diagnostic_questions: [
        {
          question_id: 'pre-01',
          prompt_hi:
            'अगर एक साइकिल सीधी सड़क पर 10 m/s की constant speed से चल रही है, तो उसका Acceleration कितना होगा?',
          options: {
            A: '10 m/s²',
            B: '0 m/s² (शून्य)',
            C: '5 m/s²',
            D: 'पता नहीं किया जा सकता',
          },
          correct_key: 'B',
          explanation_hi:
            'Acceleration का मतलब होता है समय के साथ velocity में बदलाव। यहाँ speed और दिशा दोनों constant हैं, इसलिए Acceleration = 0 m/s² होगा।',
        },
        {
          question_id: 'pre-02',
          prompt_hi:
            'किसी वस्तु पर 12 N का Force दाईं ओर और 5 N का Force बाईं ओर लग रहा है। कुल Net Force और दिशा क्या होगी?',
          options: {
            A: '17 N दाईं ओर',
            B: '7 N बाईं ओर',
            C: '7 N दाईं ओर',
            D: '0 N (Equilibrium)',
          },
          correct_key: 'C',
          explanation_hi:
            'विपरीत दिशा के forces घटते हैं। 12 N − 5 N = 7 N, और दिशा बड़े Force (दाईं ओर) की तरफ़ होती है।',
        },
        {
          question_id: 'pre-03',
          prompt_hi:
            'SI प्रणाली में Force का सही मात्रक (unit) क्या है?',
          options: {
            A: 'Joule (जूल)',
            B: 'Watt (वाट)',
            C: 'Newton (न्यूटन, kg·m/s²)',
            D: 'Pascal (पास्कल)',
          },
          correct_key: 'C',
          explanation_hi:
            'F = m × a से mass (kg) × acceleration (m/s²) = kg·m/s², जिसे Newton (N) कहते हैं।',
        },
      ],
      refresher_cards: [
        {
          card_id: 'ref-01',
          title_hi: 'Velocity vs Acceleration',
          body_hi:
            'Velocity बताती है कि वस्तु कितनी तेज़ और किस दिशा में चल रही है। Acceleration तब होता है जब velocity बढ़ती, घटती या दिशा बदलती है।',
          key_takeaway_hi: 'Constant velocity का सीधा मतलब: Acceleration = 0।',
        },
        {
          card_id: 'ref-02',
          title_hi: 'Vector Direction & Net Force',
          body_hi:
            'Force एक vector है — इसका मान (N) और दिशा दोनों ज़रूरी हैं। एक ही दिशा के forces जुड़ते हैं, उल्टी दिशा के forces घटते हैं।',
          key_takeaway_hi: 'Net Force = सभी forces का vector जोड़।',
        },
        {
          card_id: 'ref-03',
          title_hi: 'SI Unit: Newton (N)',
          body_hi:
            '1 Newton वह Force है जो 1 kg की वस्तु में 1 m/s² का Acceleration पैदा कर दे।',
          key_takeaway_hi: '1 N = 1 kg · m/s²।',
        },
      ],
    },
    topics: [
      {
        topic_id: 'topic-01-intro',
        title_en: 'Introduction to Motion & Forces',
        title_hi: 'गति और बल का परिचय',
        duration_min: 6,
        concept_en:
          'Aristotle believed a constant force is needed to keep a body moving. Galileo overturned this using smooth inclined planes, showing that friction—not motion itself—causes objects to stop.',
        explanations: {
          simplified_hi:
            'पहले लोग सोचते थे कि किसी चीज़ को चलाते रहने के लिए लगातार Force देना पड़ता है। गैलीलियो ने बताया कि ऐसा नहीं है। असल में Friction हर चलती हुई वस्तु को धीमा करता है। अगर Friction बिल्कुल न हो, तो एक चलती हुई गेंद Uniform Velocity से आगे बढ़ती ही रहेगी।',
          exam_ready_hi:
            'अरस्तू की भ्रांति (Aristotelian Fallacy) के विपरीत, गैलीलियो के घर्षण-रहित आनत तल प्रयोग से सिद्ध हुआ कि गति बनाए रखने के लिए External Force आवश्यक नहीं है। वस्तु को रोकने वाला मुख्य कारण Friction है। जब Net Force शून्य हो, तो वस्तु Equilibrium में रहती है।',
          simplified_audio_path: 'audio/topic01_simp.mp3',
          simplified_caption_path: 'captions/topic01_simp.vtt',
          exam_ready_audio_path: 'audio/topic01_exam.mp3',
          exam_ready_caption_path: 'captions/topic01_exam.vtt',
          locked_terms_used: ['Force', 'Friction', 'Uniform Velocity', 'External Force', 'Net Force', 'Equilibrium'],
        },
        equations: [
          {
            equation_id: 'eq-01',
            latex: '\\sum \\vec{F} = 0 \\implies \\vec{a} = 0',
            mathml: '<math><mo>&#x2211;</mo><mover><mi>F</mi><mo>&#x2192;</mo></mover><mo>=</mo><mn>0</mn><mo>&#x21D2;</mo><mover><mi>a</mi><mo>&#x2192;</mo></mover><mo>=</mo><mn>0</mn></math>',
            verbalized_hi:
              'सभी बलों का वेक्टर योग शून्य होने का अर्थ है कि त्वरण यानी Acceleration शून्य होगा।',
            steps: [
              {
                step_number: 1,
                expression_latex: 'F_{\\text{push}} = F_{\\text{friction}}',
                explanation_hi: 'आगे का धक्का और पीछे का Friction जब बराबर हों।',
                audio_path: 'audio/eq01_s1.mp3',
                caption_path: 'captions/eq01_s1.vtt',
              },
              {
                step_number: 2,
                expression_latex: 'F_{\\text{net}} = F_{\\text{push}} - F_{\\text{friction}} = 0',
                explanation_hi: 'दोनों विपरीत forces एक-दूसरे को काटकर Net Force शून्य बना देते हैं।',
                audio_path: 'audio/eq01_s2.mp3',
                caption_path: 'captions/eq01_s2.vtt',
              },
            ],
          },
        ],
        diagrams: [
          {
            diagram_id: 'diag-01',
            template_type: 'horizontal_block',
            title_hi: 'क्षैतिज सतह पर ब्लॉक का Free-Body Diagram',
            aria_description:
              'एक 5 किलोग्राम का ब्लॉक समतल सतह पर रखा है। नीचे की ओर भार mg, ऊपर की ओर Normal Reaction N, दाईं ओर Applied Force F, और बाईं ओर Friction f लग रहा है।',
            svg_markup: '',
            steps: [
              {
                step_number: 1,
                highlight_element_id: 'vec-weight',
                label_hi: 'नीचे की ओर भार (Weight = mg)',
                explanation_hi: 'पृथ्वी हर वस्तु को अपने केंद्र की ओर mg Force से खींचती है।',
                audio_path: 'audio/diag01_s1.mp3',
              },
              {
                step_number: 2,
                highlight_element_id: 'vec-normal',
                label_hi: 'ऊपर की ओर Normal Reaction (N)',
                explanation_hi: 'सतह वस्तु को नीचे धँसने से रोकने के लिए ठीक लंबवत ऊपर Normal Reaction लगाती है।',
                audio_path: 'audio/diag01_s2.mp3',
              },
              {
                step_number: 3,
                highlight_element_id: 'vec-friction',
                label_hi: 'बाईं ओर Friction (f)',
                explanation_hi: 'Friction हमेशा संभावित या वास्तविक गति के विपरीत दिशा में लगता है।',
                audio_path: 'audio/diag01_s3.mp3',
              },
            ],
          },
        ],
        worked_examples: [
          {
            example_id: 'we-01',
            problem_hi:
              'एक मेज़ पर रखे ब्लॉक पर दाईं ओर 8 N Force और बाईं ओर 8 N Friction लग रहा है। Net Force कितना होगा?',
            given_values: { F_right: '8 N', F_friction: '8 N' },
            solution_steps_hi: [
              'विपरीत दिशा होने के कारण F_net = F_right − F_friction।',
              'F_net = 8 N − 8 N = 0 N।',
              'चूँकि Net Force शून्य है, वस्तु Equilibrium में रहेगी।',
            ],
            final_answer: '0 N (Equilibrium)',
            sympy_expression: '8 - 8',
            sympy_verified: true,
          },
        ],
        diagnostic_quizzes: [],
      },
      {
        topic_id: 'topic-02-first-law',
        title_en: "Newton's First Law of Motion",
        title_hi: 'न्यूटन की गति का प्रथम नियम',
        duration_min: 10,
        concept_en:
          'Every body continues to be in its state of rest or of uniform motion in a straight line unless compelled by some external unbalanced force to act otherwise.',
        explanations: {
          simplified_hi:
            'जब कोई वस्तु रुकी हो, तो वह रुकी ही रहना चाहती है। अगर वह सीधी रेखा में Uniform Velocity से चल रही है, तो वह वैसे ही चलती रहना चाहती है। इस स्वभाव को Inertia कहते हैं। बिना किसी External Force के उसकी अवस्था नहीं बदल सकती। जब कुल Net Force शून्य हो, तो Acceleration भी शून्य रहता है।',
          exam_ready_hi:
            'न्यूटन के प्रथम नियम (Law of Inertia) के अनुसार प्रत्येक पिंड अपनी विरामावस्था अथवा सीधी रेखा में Uniform Velocity की अवस्था तब तक बनाए रखता है, जब तक उस पर कोई असंतुलित External Force कार्य न करे। गणितीय रूप से यदि Net Force शून्य है (ΣF = 0), तो पिंड Equilibrium में होगा और उसका Acceleration शून्य होगा।',
          simplified_audio_path: 'audio/topic02_simp.mp3',
          simplified_caption_path: 'captions/topic02_simp.vtt',
          exam_ready_audio_path: 'audio/topic02_exam.mp3',
          exam_ready_caption_path: 'captions/topic02_exam.vtt',
          locked_terms_used: ['Inertia', 'Net Force', 'Uniform Velocity', 'External Force', 'Acceleration', 'Equilibrium'],
        },
        equations: [
          {
            equation_id: 'eq-02',
            latex: '\\vec{F}_{\\text{net}} = 0 \\iff \\vec{v} = \\text{constant}',
            mathml: '<math><msub><mover><mi>F</mi><mo>&#x2192;</mo></mover><mi>net</mi></msub><mo>=</mo><mn>0</mn><mo>&#x21D4;</mo><mover><mi>v</mi><mo>&#x2192;</mo></mover><mo>=</mo><mi>constant</mi></math>',
            verbalized_hi:
              'यदि कुल नेट फ़ोर्स शून्य है, तो वेग यानी वेलोसिटी स्थिर रहेगी और त्वरण शून्य होगा।',
            steps: [
              {
                step_number: 1,
                expression_latex: '\\vec{F}_{\\text{net}} = \\vec{F}_1 + \\vec{F}_2 + \\dots = 0',
                explanation_hi: 'वस्तु पर लगने वाले सभी बाहरी बलों का वेक्टर योग शून्य मानिए।',
                audio_path: 'audio/eq02_s1.mp3',
                caption_path: 'captions/eq02_s1.vtt',
              },
              {
                step_number: 2,
                expression_latex: '\\vec{a} = \\frac{\\vec{F}_{\\text{net}}}{m} = \\frac{0}{m} = 0',
                explanation_hi: 'चूँकि Net Force शून्य है, इसलिए Acceleration भी शून्य हो जाता है।',
                audio_path: 'audio/eq02_s2.mp3',
                caption_path: 'captions/eq02_s2.vtt',
              },
              {
                step_number: 3,
                expression_latex: '\\Delta \\vec{v} = 0 \\implies \\vec{v} = \\text{constant}',
                explanation_hi: 'त्वरण शून्य होने पर वस्तु या तो स्थिर (v = 0) रहती है या Uniform Velocity से चलती रहती है।',
                audio_path: 'audio/eq02_s3.mp3',
                caption_path: 'captions/eq02_s3.vtt',
              },
            ],
          },
        ],
        diagrams: [
          {
            diagram_id: 'diag-02',
            template_type: 'horizontal_block',
            title_hi: 'न्यूटन का प्रथम नियम — संतुलित बल (Equilibrium)',
            aria_description:
              'एक 10 किलोग्राम का ब्लॉक चिकनी सतह पर v वेग से चल रहा है। ऊपर Normal Reaction N और नीचे भार mg बराबर हैं। आगे 15 N और पीछे 15 N बराबर हैं, इसलिए Net Force शून्य है।',
            svg_markup: '',
            steps: [
              {
                step_number: 1,
                highlight_element_id: 'block-body',
                label_hi: 'Block (m = 10 kg) & Inertia',
                explanation_hi: 'ब्लॉक के पास mass है, इसलिए उसमें अपनी अवस्था बनाए रखने का Inertia है।',
                audio_path: 'audio/diag02_s1.mp3',
              },
              {
                step_number: 2,
                highlight_element_id: 'vec-weight',
                label_hi: 'Weight (mg = 98 N) नीचे',
                explanation_hi: 'पृथ्वी का गुरुत्वाकर्षण बल सीधे नीचे की दिशा में कार्य करता है।',
                audio_path: 'audio/diag02_s2.mp3',
              },
              {
                step_number: 3,
                highlight_element_id: 'vec-normal',
                label_hi: 'Normal Reaction (N = 98 N) ऊपर',
                explanation_hi: 'सतह का Normal Reaction भार को पूरी तरह संतुलित कर देता है (N = mg)।',
                audio_path: 'audio/diag02_s3.mp3',
              },
              {
                step_number: 4,
                highlight_element_id: 'vec-applied',
                label_hi: 'Applied Force vs Friction',
                explanation_hi: 'जब F = f = 15 N हों, तो क्षैतिज दिशा में भी Net Force = 0 और ब्लॉक Uniform Velocity से चलता रहता है।',
                audio_path: 'audio/diag02_s4.mp3',
              },
            ],
          },
        ],
        worked_examples: [
          {
            example_id: 'we-02',
            problem_hi:
              'एक 4 kg का ट्रॉली बैग 3 m/s की Uniform Velocity से आगे खींचा जा रहा है। यदि Friction 12 N है, तो कुल Net Force और ज़रूरी खींचने वाला Force कितना होगा?',
            given_values: { mass: '4 kg', velocity: '3 m/s (constant)', Friction: '12 N' },
            solution_steps_hi: [
              'Velocity स्थिर है (Uniform Velocity), इसलिए Acceleration a = 0 m/s²।',
              'न्यूटन के प्रथम नियम से Net Force = 0 N होना चाहिए।',
              'इसलिए खींचने वाला Force = Friction = 12 N।',
            ],
            final_answer: 'Net Force = 0 N, Applied Force = 12 N',
            sympy_expression: '12 - 12',
            sympy_verified: true,
          },
        ],
        diagnostic_quizzes: [
          {
            question_id: 'mcq-first-law-01',
            prompt_hi:
              'एक वस्तु सीधी रेखा में constant velocity (Uniform Velocity) से चल रही है। क्या उसे लगातार चलाते रहने के लिए किसी continuous Net Force की ज़रूरत है?',
            options: [
              {
                key: 'A',
                text_hi: 'हाँ, बिना लगातार Force के वह तुरंत रुक जाएगी।',
                is_correct: false,
                misconception_id: 'impetus-misconception',
              },
              {
                key: 'B',
                text_hi: 'नहीं, Inertia के कारण वह बिना Net Force के चलती रहेगी।',
                is_correct: true,
                misconception_id: null,
              },
              {
                key: 'C',
                text_hi: 'हाँ, केवल तभी जब उसका mass 5 kg से ज़्यादा हो।',
                is_correct: false,
                misconception_id: 'mass-threshold-misconception',
              },
              {
                key: 'D',
                text_hi: 'Force केवल उसकी दिशा ऊपर की ओर रखने में लगता है।',
                is_correct: false,
                misconception_id: 'direction-force-misconception',
              },
            ],
            sympy_expression: '0',
            sympy_verified: true,
            remediations: {
              'impetus-misconception': {
                misconception_id: 'impetus-misconception',
                diagnosis_label_en: 'Common intuition: objects need a continuous push to keep moving',
                diagnosis_label_hi: 'आम सोच: किसी वस्तु को चलाते रहने के लिए लगातार धक्का देना ज़रूरी है',
                simpler_explanation_hi:
                  'कोई बात नहीं — यह सबसे आम भ्रम है! रोज़मर्रा की ज़िंदगी में चीज़ें इसलिए रुक जाती हैं क्योंकि Friction उन्हें रोकता है। असल में किसी वस्तु को चलाने के लिए नहीं, बल्कि उसकी speed बदलने के लिए Force चाहिए। Friction न हो तो Inertia के कारण वस्तु खुद ही चलती रहती है।',
                audio_path: 'audio/rem_impetus.mp3',
                caption_path: 'captions/rem_impetus.vtt',
                micro_worked_example_hi:
                  'बर्फ़ की बहुत चिकनी सतह पर एक puck को एक बार हल्का धक्का दीजिए। हाथ हटाने के बाद भी वह काफ़ी दूर तक Uniform Velocity से फिसलता रहता है क्योंकि Friction लगभग शून्य है और Inertia उसे आगे बढ़ाए रखता है।',
                verification_question: {
                  prompt_hi:
                    'पुनः जाँच: अंतरिक्ष (space) में जहाँ Friction शून्य है, एक 2 kg का यान 50 m/s की speed से चल रहा है। उसका इंजन बंद कर देने पर 10 सेकंड बाद उसकी speed क्या होगी?',
                  options: {
                    A: '0 m/s — इंजन बंद होते ही रुक जाएगा।',
                    B: '25 m/s — धीरे-धीरे कम हो जाएगी।',
                    C: '50 m/s — बिना बदलाव के चलती रहेगी।',
                    D: '100 m/s — अपने आप बढ़ जाएगी।',
                  },
                  correct_key: 'C',
                  success_feedback_hi:
                    'शाबाश! बिल्कुल सही। शून्य External Force होने पर Inertia के कारण यान की Uniform Velocity 50 m/s ही बनी रहेगी।',
                  sympy_expression: '50 + 0 * 10',
                  sympy_verified: true,
                },
              },
              'mass-threshold-misconception': {
                misconception_id: 'mass-threshold-misconception',
                diagnosis_label_en: 'Mass threshold confusion: thinking heavy objects need continuous Force',
                diagnosis_label_hi: 'Mass भ्रम: भारी वस्तु को चलाते रहने के लिए लगातार Force चाहिए',
                simpler_explanation_hi:
                  'चाहे वस्तु 1 kg की हो या 1000 kg की — एक बार Uniform Velocity मिल जाने के बाद, बिना Friction के किसी भी mass को चलाते रहने के लिए Net Force शून्य ही चाहिए। ज़्यादा mass का मतलब ज़्यादा Inertia है, यानी गति को बदलना या रोकना और कठिन होता है!',
                audio_path: 'audio/rem_impetus.mp3',
                caption_path: 'captions/rem_impetus.vtt',
                micro_worked_example_hi:
                  'अंतरिक्ष में एक भारी satellite (500 kg) और एक हल्की गेंद (1 kg) दोनों बिना इंजन चलाए एक जैसी Uniform Velocity से चलते रहते हैं। दोनों पर Net Force = 0 है।',
                verification_question: {
                  prompt_hi:
                    'पुनः जाँच: Friction-free सतह पर एक 50 kg का ब्लॉक और एक 2 kg का ब्लॉक दोनों 10 m/s की Uniform Velocity से चल रहे हैं। किस पर ज़्यादा continuous Force चाहिए?',
                  options: {
                    A: '50 kg ब्लॉक पर ज़्यादा Force चाहिए।',
                    B: '2 kg ब्लॉक पर ज़्यादा Force चाहिए।',
                    C: 'दोनों में से किसी पर नहीं — दोनों के लिए Net Force = 0 N।',
                    D: '50 kg ब्लॉक को कम से कम 50 N लगातार चाहिए।',
                  },
                  correct_key: 'C',
                  success_feedback_hi:
                    'बिल्कुल सही! First Law सभी mass के लिए बराबर लागू होता है — Uniform Velocity बनाए रखने के लिए Net Force = 0 चाहिए।',
                  sympy_expression: '0',
                  sympy_verified: true,
                },
              },
              'direction-force-misconception': {
                misconception_id: 'direction-force-misconception',
                diagnosis_label_en: 'Direction confusion: thinking straight-line motion needs a guide Force',
                diagnosis_label_hi: 'दिशा का भ्रम: सीधी रेखा में चलते रहने के लिए Force चाहिए',
                simpler_explanation_hi:
                  'दिशा को सीधा बनाए रखने के लिए Force नहीं चाहिए — दिशा मोड़ने (change करने) के लिए External Force चाहिए! बिना Net Force के कोई वस्तु न तो मुड़ती है और न ही अपनी speed बदलती है।',
                audio_path: 'audio/rem_impetus.mp3',
                caption_path: 'captions/rem_impetus.vtt',
                micro_worked_example_hi:
                  'जब कोई गेंद एक सीधी frictionless पटरी पर लुढ़कती है, वह अपने आप सीधी चलती रहती है। उसे केवल तभी Force की ज़रूरत होती है जब आप उसे दाएँ, बाएँ या ऊपर मोड़ना चाहते हैं।',
                verification_question: {
                  prompt_hi:
                    'पुनः जाँच: कोई वस्तु सीधी रेखा में Uniform Velocity से जा रही है। उस पर External Force कब लगाना पड़ेगा?',
                  options: {
                    A: 'उसी सीधी रेखा में आगे बढ़ते रहने के लिए।',
                    B: 'केवल उसकी speed या दिशा बदलने के लिए।',
                    C: 'जब वह हर 10 मीटर पूरी कर ले।',
                    D: 'हमेशा ऊपर की दिशा में।',
                  },
                  correct_key: 'B',
                  success_feedback_hi:
                    'शानदार! External Force केवल state बदलने (speed या direction में परिवर्तन) के लिए आवश्यक होता है।',
                  sympy_expression: '0',
                  sympy_verified: true,
                },
              },
            },
          },
        ],
      },
      {
        topic_id: 'topic-03-inertia',
        title_en: 'Inertia and Mass',
        title_hi: 'जड़त्व (Inertia) और द्रव्यमान',
        duration_min: 7,
        concept_en:
          'Mass is the quantitative measure of inertia. Greater mass means greater resistance to any change in state of rest or motion.',
        explanations: {
          simplified_hi:
            'एक खाली बाल्टी और एक पानी से भरी बाल्टी को धक्का देकर देखिए। भरी बाल्टी को हिलाना ज़्यादा मुश्किल है क्योंकि उसका mass ज़्यादा है। इसलिए कहते हैं: जितना ज़्यादा mass, उतना ज़्यादा Inertia। तीन तरह के Inertia होते हैं — rest, motion, और direction का।',
          exam_ready_hi:
            'Inertia किसी पिंड का वह आंतरिक गुण है जो उसकी विरामावस्था, गति या दिशा में परिवर्तन का विरोध करता है। पिंड का द्रव्यमान (mass) उसके Inertia का संख्यात्मक माप है। समान Force लगाने पर अधिक mass वाली वस्तु में Acceleration कम उत्पन्न होता है।',
          simplified_audio_path: 'audio/topic03_simp.mp3',
          simplified_caption_path: 'captions/topic03_simp.vtt',
          exam_ready_audio_path: 'audio/topic03_exam.mp3',
          exam_ready_caption_path: 'captions/topic03_exam.vtt',
          locked_terms_used: ['Inertia', 'Force', 'Acceleration'],
        },
        equations: [
          {
            equation_id: 'eq-03',
            latex: 'a \\propto \\frac{1}{m} \\quad (\\text{for constant } F)',
            mathml: '<math><mi>a</mi><mo>&#x221D;</mo><mfrac><mn>1</mn><mi>m</mi></mfrac></math>',
            verbalized_hi:
              'स्थिर बल लगाने पर त्वरण यानी Acceleration द्रव्यमान के व्युत्क्रमानुपाती होता है।',
            steps: [
              {
                step_number: 1,
                expression_latex: 'm_1 = 2\\text{ kg}, \\; m_2 = 10\\text{ kg}',
                explanation_hi: 'दो वस्तुएँ लें जिनमें दूसरी वस्तु 5 गुना भारी है।',
                audio_path: 'audio/eq03_s1.mp3',
                caption_path: 'captions/eq03_s1.vtt',
              },
              {
                step_number: 2,
                expression_latex: 'a_1 = \\frac{20}{2} = 10\\text{ m/s}^2, \\; a_2 = \\frac{20}{10} = 2\\text{ m/s}^2',
                explanation_hi: '20 N Force लगाने पर भारी वस्तु का Acceleration 5 गुना कम होगा।',
                audio_path: 'audio/eq03_s2.mp3',
                caption_path: 'captions/eq03_s2.vtt',
              },
            ],
          },
        ],
        diagrams: [
          {
            diagram_id: 'diag-03',
            template_type: 'inclined_plane',
            title_hi: 'आनत तल (Inclined Plane) पर भार के घटक',
            aria_description:
              'θ कोण वाले आनत तल पर एक ब्लॉक रखा है। उसका भार mg सीधे नीचे लगता है जिसे दो घटकों में बाँटा गया है: तल के समानांतर mg sinθ और तल के लंबवत mg cosθ।',
            svg_markup: '',
            steps: [
              {
                step_number: 1,
                highlight_element_id: 'inc-weight',
                label_hi: 'सीधे नीचे Weight (mg)',
                explanation_hi: 'गुरुत्वाकर्षण हमेशा पृथ्वी की ओर सीधा नीचे कार्य करता है।',
                audio_path: 'audio/diag03_s1.mp3',
              },
              {
                step_number: 2,
                highlight_element_id: 'inc-normal',
                label_hi: 'तल के लंबवत Normal Reaction (mg cosθ)',
                explanation_hi: 'Normal Reaction सतह से ठीक 90° पर ऊपर लगता है।',
                audio_path: 'audio/diag03_s2.mp3',
              },
              {
                step_number: 3,
                highlight_element_id: 'inc-parallel',
                label_hi: 'तल के नीचे mg sinθ घटक',
                explanation_hi: 'यही घटक ब्लॉक को ढलान पर नीचे फिसलाने की कोशिश करता है।',
                audio_path: 'audio/diag03_s3.mp3',
              },
            ],
          },
        ],
        worked_examples: [
          {
            example_id: 'we-03',
            problem_hi:
              'किस वस्तु का Inertia अधिक होगा: 500 g की क्रिकेट गेंद या 50 kg की अलमारी?',
            given_values: { m_ball: '0.5 kg', m_almirah: '50 kg' },
            solution_steps_hi: [
              'Inertia सीधे mass पर निर्भर करता है।',
              '50 kg > 0.5 kg (100 गुना अधिक)।',
              'इसलिए अलमारी का Inertia 100 गुना अधिक है।',
            ],
            final_answer: '50 kg की अलमारी (100× अधिक Inertia)',
            sympy_expression: '50 / 0.5',
            sympy_verified: true,
          },
        ],
        diagnostic_quizzes: [],
      },
      {
        topic_id: 'topic-04-second-law',
        title_en: "Newton's Second Law of Motion",
        title_hi: 'न्यूटन की गति का द्वितीय नियम',
        duration_min: 11,
        concept_en:
          'The rate of change of momentum of a body is directly proportional to the applied net force and takes place in the direction in which the force acts.',
        explanations: {
          simplified_hi:
            'जब आप किसी चीज़ पर असंतुलित Net Force लगाते हैं, तो उसका Momentum बदलने लगता है। ज़्यादा Force लगाने पर तेज़ी से Acceleration होता है। आसान सूत्र याद रखें: F = m × a।',
          exam_ready_hi:
            'न्यूटन के द्वितीय नियम के अनुसार किसी वस्तु के संवेग (Momentum) परिवर्तन की दर उस पर आरोपित Net Force के समानुपाती होती है और उसी दिशा में होती है: F = dp/dt। स्थिर द्रव्यमान (m) के लिए यह प्रसिद्ध समीकरण F = m × a देता है।',
          simplified_audio_path: 'audio/topic04_simp.mp3',
          simplified_caption_path: 'captions/topic04_simp.vtt',
          exam_ready_audio_path: 'audio/topic04_exam.mp3',
          exam_ready_caption_path: 'captions/topic04_exam.vtt',
          locked_terms_used: ['Net Force', 'Momentum', 'Acceleration'],
        },
        equations: [
          {
            equation_id: 'eq-04',
            latex: '\\vec{F}_{\\text{net}} = \\frac{d\\vec{p}}{dt} = m\\vec{a}',
            mathml: '<math><msub><mover><mi>F</mi><mo>&#x2192;</mo></mover><mi>net</mi></msub><mo>=</mo><mfrac><mrow><mi>d</mi><mover><mi>p</mi><mo>&#x2192;</mo></mover></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mi>m</mi><mover><mi>a</mi><mo>&#x2192;</mo></mover></math>',
            verbalized_hi:
              'कुल नेट फ़ोर्स बराबर है मोमेंटम में बदलाव की दर के, जो स्थिर द्रव्यमान के लिए द्रव्यमान गुणा त्वरण यानी एम ए होता है।',
            steps: [
              {
                step_number: 1,
                expression_latex: 'p = m \\cdot v',
                explanation_hi: 'Momentum वस्तु के mass और velocity का गुणनफल होता है।',
                audio_path: 'audio/eq04_s1.mp3',
                caption_path: 'captions/eq04_s1.vtt',
              },
              {
                step_number: 2,
                expression_latex: 'F = \\frac{m(v - u)}{t} = m \\cdot a',
                explanation_hi: 'समय से भाग देने पर हमें सीधे Acceleration (a) मिल जाता है।',
                audio_path: 'audio/eq04_s2.mp3',
                caption_path: 'captions/eq04_s2.vtt',
              },
            ],
          },
        ],
        diagrams: [
          {
            diagram_id: 'diag-04',
            template_type: 'force_vectors',
            title_hi: 'दो बलों का Vector Addition',
            aria_description:
              'एक बिंदु पर दाईं ओर 20 N का बल और बाईं ओर 8 N का Friction लग रहा है। परिणामी Net Force 12 N दाईं ओर है।',
            svg_markup: '',
            steps: [
              {
                step_number: 1,
                highlight_element_id: 'fv-f1',
                label_hi: 'दाईं ओर F₁ = 20 N',
                explanation_hi: 'लगाया गया मुख्य खिंचाव बल दाईं ओर है।',
                audio_path: 'audio/diag04_s1.mp3',
              },
              {
                step_number: 2,
                highlight_element_id: 'fv-f2',
                label_hi: 'बाईं ओर Friction F₂ = 8 N',
                explanation_hi: 'विरोध करने वाला बल विपरीत दिशा में है।',
                audio_path: 'audio/diag04_s2.mp3',
              },
              {
                step_number: 3,
                highlight_element_id: 'fv-net',
                label_hi: 'Net Force = 12 N (दाईं ओर)',
                explanation_hi: 'परिणामी Net Force = 20 − 8 = 12 N दाईं ओर।',
                audio_path: 'audio/diag04_s3.mp3',
              },
            ],
          },
        ],
        worked_examples: [
          {
            example_id: 'we-04',
            problem_hi:
              'एक 3 kg की वस्तु पर 18 N का Net Force लगता है। उसका Acceleration निकालें।',
            given_values: { m: '3 kg', F_net: '18 N' },
            solution_steps_hi: [
              'सूत्र: F = m × a',
              'a = F / m = 18 / 3',
              'a = 6 m/s²',
            ],
            final_answer: '6 m/s²',
            sympy_expression: '18 / 3',
            sympy_verified: true,
          },
        ],
        diagnostic_quizzes: [],
      },
      {
        topic_id: 'topic-05-momentum',
        title_en: 'Momentum & Impulse',
        title_hi: 'संवेग (Momentum) और आवेग',
        duration_min: 7,
        concept_en:
          'Impulse is the product of a large force acting for a short duration and equals the total change in linear momentum.',
        explanations: {
          simplified_hi:
            'जब क्रिकेटर तेज़ गेंद पकड़ते हुए अपने हाथ पीछे खींचता है, तो वह गेंद को रोकने का समय (Δt) बढ़ा देता है। इससे Momentum तो उतना ही बदलता है, लेकिन हाथ पर लगने वाला झटका (Force) काफ़ी कम हो जाता है। इसी गुणनफल (F × Δt) को Impulse कहते हैं।',
          exam_ready_hi:
            'Impulse (J) किसी बड़े Force द्वारा बहुत कम समयांतराल (Δt) में किया गया प्रभाव है। यह सीधे वस्तु के Momentum में कुल परिवर्तन (Δp = mv − mu) के बराबर होता है। मात्रक: N·s या kg·m/s।',
          simplified_audio_path: 'audio/topic05_simp.mp3',
          simplified_caption_path: 'captions/topic05_simp.vtt',
          exam_ready_audio_path: 'audio/topic05_exam.mp3',
          exam_ready_caption_path: 'captions/topic05_exam.vtt',
          locked_terms_used: ['Impulse', 'Force', 'Momentum'],
        },
        equations: [
          {
            equation_id: 'eq-05',
            latex: 'J = F \\cdot \\Delta t = \\Delta p = m(v - u)',
            mathml: '<math><mi>J</mi><mo>=</mo><mi>F</mi><mo>&#x22C5;</mo><mi>&#x0394;t</mi><mo>=</mo><mi>&#x0394;p</mi></math>',
            verbalized_hi:
              'इम्पल्स जे बराबर है फ़ोर्स गुणा समय डेल्टा टी, जो संवेग में बदलाव डेल्टा पी के बराबर है।',
            steps: [
              {
                step_number: 1,
                expression_latex: 'F = \\frac{\\Delta p}{\\Delta t}',
                explanation_hi: 'द्वितीय नियम से Force संवेग परिवर्तन की दर है।',
                audio_path: 'audio/eq05_s1.mp3',
                caption_path: 'captions/eq05_s1.vtt',
              },
              {
                step_number: 2,
                expression_latex: 'F \\cdot \\Delta t = \\Delta p',
                explanation_hi: 'समय Δt बढ़ाने पर Force कम हो जाता है।',
                audio_path: 'audio/eq05_s2.mp3',
                caption_path: 'captions/eq05_s2.vtt',
              },
            ],
          },
        ],
        diagrams: [],
        worked_examples: [
          {
            example_id: 'we-05',
            problem_hi:
              'यदि 0.5 kg की गेंद 10 m/s से रुककर 0 m/s पर आती है, तो Impulse का परिमाण कितना है?',
            given_values: { m: '0.5 kg', u: '10 m/s', v: '0 m/s' },
            solution_steps_hi: [
              'Δp = m(v − u) = 0.5 × (0 − 10) = −5 kg·m/s',
              'Impulse का परिमाण = |Δp| = 5 N·s।',
            ],
            final_answer: '5 N·s',
            sympy_expression: 'abs(0.5 * (0 - 10))',
            sympy_verified: true,
          },
        ],
        diagnostic_quizzes: [],
      },
      {
        topic_id: 'topic-06-third-law',
        title_en: "Newton's Third Law of Motion",
        title_hi: 'न्यूटन की गति का तृतीय नियम',
        duration_min: 7,
        concept_en:
          'To every action, there is always an equal and opposite reaction. Action and reaction always act on two different bodies.',
        explanations: {
          simplified_hi:
            'जब आप दीवार को धक्का देते हैं, तो दीवार भी आपको ठीक उतना ही उल्टा धक्का देती है। सबसे ज़रूरी बात: ये दोनों Force अलग-अलग वस्तुओं पर लगते हैं। इसलिए ये आपस में एक-दूसरे को cancel नहीं करते।',
          exam_ready_hi:
            'न्यूटन के तृतीय नियम के अनुसार प्रत्येक क्रिया (Action) के बराबर तथा विपरीत प्रतिक्रिया (Reaction) होती है: F_AB = −F_BA। क्रिया और प्रतिक्रिया सदैव दो भिन्न पिंडों पर एक साथ कार्य करते हैं, अतः वे एक-दूसरे को निरस्त (cancel) नहीं कर सकते।',
          simplified_audio_path: 'audio/topic06_simp.mp3',
          simplified_caption_path: 'captions/topic06_simp.vtt',
          exam_ready_audio_path: 'audio/topic06_exam.mp3',
          exam_ready_caption_path: 'captions/topic06_exam.vtt',
          locked_terms_used: ['Force', 'Normal Reaction'],
        },
        equations: [
          {
            equation_id: 'eq-06',
            latex: '\\vec{F}_{AB} = -\\vec{F}_{BA}',
            mathml: '<math><msub><mover><mi>F</mi><mo>&#x2192;</mo></mover><mrow><mi>A</mi><mi>B</mi></mrow></msub><mo>=</mo><mo>-</mo><msub><mover><mi>F</mi><mo>&#x2192;</mo></mover><mrow><mi>B</mi><mi>A</mi></mrow></msub></math>',
            verbalized_hi:
              'वस्तु ए पर बी द्वारा लगाया गया बल, वस्तु बी पर ए द्वारा लगाए गए बल के बराबर और विपरीत दिशा में होता है।',
            steps: [
              {
                step_number: 1,
                expression_latex: '|\\vec{F}_{AB}| = |\\vec{F}_{BA}|',
                explanation_hi: 'दोनों बलों का परिमाण हमेशा बिल्कुल बराबर होता है।',
                audio_path: 'audio/eq06_s1.mp3',
                caption_path: 'captions/eq06_s1.vtt',
              },
              {
                step_number: 2,
                expression_latex: '\\text{Different bodies } A \\neq B',
                explanation_hi: 'चूँकि दोनों अलग वस्तुओं पर लगते हैं, इसलिए Net Force शून्य नहीं होता।',
                audio_path: 'audio/eq06_s2.mp3',
                caption_path: 'captions/eq06_s2.vtt',
              },
            ],
          },
        ],
        diagrams: [],
        worked_examples: [],
        diagnostic_quizzes: [
          {
            question_id: 'mcq-third-law-01',
            prompt_hi:
              'एक घोड़ा गाड़ी को आगे खींचता है। यदि गाड़ी भी घोड़े को उतने ही Force से पीछे खींचती है, तो गाड़ी आगे कैसे चल पाती है?',
            options: [
              {
                key: 'A',
                text_hi: 'क्योंकि Action और Reaction एक ही वस्तु पर लगकर cancel हो जाते हैं।',
                is_correct: false,
                misconception_id: 'cancel-misconception',
              },
              {
                key: 'B',
                text_hi: 'Action-Reaction अलग वस्तुओं पर लगते हैं; घोड़ा ज़मीन को पीछे धक्का देता है जिससे ज़मीन का Friction उसे आगे धकेलता है।',
                is_correct: true,
                misconception_id: null,
              },
              {
                key: 'C',
                text_hi: 'क्योंकि घोड़ा हमेशा गाड़ी से ज़्यादा भारी होता है।',
                is_correct: false,
                misconception_id: 'heavier-wins-misconception',
              },
              {
                key: 'D',
                text_hi: 'क्योंकि Action बल हमेशा Reaction बल से बड़ा होता है।',
                is_correct: false,
                misconception_id: 'unequal-pair-misconception',
              },
            ],
            sympy_expression: null,
            sympy_verified: true,
            remediations: {
              'cancel-misconception': {
                misconception_id: 'cancel-misconception',
                diagnosis_label_en: 'Common intuition: action and reaction cancel each other out',
                diagnosis_label_hi: 'आम सोच: Action और Reaction एक-दूसरे को रद्द कर देते हैं',
                simpler_explanation_hi:
                  'केवल वे forces एक-दूसरे को cancel करते हैं जो एक ही वस्तु पर लगें। घोड़े का बल गाड़ी पर लगता है, और गाड़ी का बल घोड़े पर। दोनों अलग वस्तुएँ हैं! ज़मीन से मिलने वाला आगे का Friction ही घोड़े और गाड़ी को आगे बढ़ाता है।',
                audio_path: 'audio/rem_cancel.mp3',
                caption_path: 'captions/rem_cancel.vtt',
                micro_worked_example_hi:
                  'तैरते समय आप पानी को पीछे धक्का देते हैं (Action पानी पर), और पानी आपको आगे धक्का देता है (Reaction आप पर)। इसलिए आप आगे बढ़ते हैं!',
                verification_question: {
                  prompt_hi:
                    'पुनः जाँच: रॉकेट ऊपर उड़ने के लिए किसे नीचे धक्का देता है?',
                  options: {
                    A: 'हवा को नीचे धक्का देता है।',
                    B: 'जली हुई गैसों को तेज़ी से नीचे फेंकता है, और गैसें रॉकेट को ऊपर धकेलती हैं।',
                    C: 'रॉकेट पर केवल गुरुत्वाकर्षण लगता है।',
                    D: 'Action बल Reaction से बड़ा होता है।',
                  },
                  correct_key: 'B',
                  success_feedback_hi:
                    'बहुत बढ़िया! रॉकेट गैसों को नीचे फेंकता है (Action गैस पर) और गैसें रॉकेट को ऊपर धकेलती हैं (Reaction रॉकेट पर)।',
                  sympy_expression: null,
                  sympy_verified: true,
                },
              },
              'heavier-wins-misconception': {
                misconception_id: 'heavier-wins-misconception',
                diagnosis_label_en: 'Mass bias: thinking the heavier object pushes harder',
                diagnosis_label_hi: 'भार का भ्रम: भारी वस्तु ज़्यादा Force लगाती है',
                simpler_explanation_hi:
                  'यह बात चौंकाती है, लेकिन Newton\'s Third Law के अनुसार Action और Reaction का परिमाण हमेशा बराबर होता है — चाहे एक वस्तु भारी हो या हल्की! गाड़ी आगे इसलिए बढ़ती है क्योंकि ज़मीन घोड़े के पैरों को आगे की दिशा में Friction बल देती है।',
                audio_path: 'audio/rem_cancel.mp3',
                caption_path: 'captions/rem_cancel.vtt',
                micro_worked_example_hi:
                  'जब एक भारी ट्रक छोटी कार से टकराता है, दोनों पर टकराव का Force बराबर लगता है; लेकिन छोटी कार का mass कम होने से उसका Acceleration ज़्यादा होता है।',
                verification_question: {
                  prompt_hi:
                    'पुनः जाँच: यदि पृथ्वी (बहुत भारी) एक सेब (हल्का) को नीचे खींचती है, तो सेब पृथ्वी को कितने Force से ऊपर खींचता है?',
                  options: {
                    A: 'शून्य Force से।',
                    B: 'बहुत कम Force से।',
                    C: 'बिल्कुल बराबर Force से, विपरीत दिशा में।',
                    D: 'पृथ्वी के भार से ज़्यादा Force से।',
                  },
                  correct_key: 'C',
                  success_feedback_hi:
                    'शाबाश! सेब और पृथ्वी एक-दूसरे पर बिल्कुल बराबर और विपरीत Force लगाते हैं; पृथ्वी का mass बहुत ज़्यादा होने से उसका हिलना नज़र नहीं आता।',
                  sympy_expression: null,
                  sympy_verified: true,
                },
              },
              'unequal-pair-misconception': {
                misconception_id: 'unequal-pair-misconception',
                diagnosis_label_en: 'Magnitude error: thinking Action is stronger than Reaction',
                diagnosis_label_hi: 'परिमाण त्रुटि: Action बल को Reaction से बड़ा समझना',
                simpler_explanation_hi:
                  'Newton\'s Third Law हमेशा बराबर जोड़ी देता है: F_AB = −F_BA। अगर Action बल Reaction से बड़ा होता, तो पूरी physics टूट जाती! गति शुरू होने का कारण बल का बड़ा होना नहीं, बल्कि घोड़े + गाड़ी पर लगने वाला कुल External Friction है।',
                audio_path: 'audio/rem_cancel.mp3',
                caption_path: 'captions/rem_cancel.vtt',
                micro_worked_example_hi:
                  'दीवार को 20 N से धक्का देने पर दीवार भी आपके हाथ पर ठीक 20 N विपरीत Force लगाती है — 19 N नहीं, 21 N नहीं!',
                verification_question: {
                  prompt_hi:
                    'पुनः जाँच: आप मेज़ पर नीचे की ओर 15 N का Force लगाते हैं। मेज़ आपके हाथ पर कितना Reaction Force लगाएगी?',
                  options: {
                    A: '10 N ऊपर की ओर।',
                    B: '15 N ऊपर की ओर (बिल्कुल बराबर और विपरीत)।',
                    C: '30 N ऊपर की ओर।',
                    D: '0 N क्योंकि मेज़ स्थिर है।',
                  },
                  correct_key: 'B',
                  success_feedback_hi:
                    'बिल्कुल सही! प्रत्येक Action के लिए ठीक बराबर और विपरीत Reaction लगता है (15 N ऊपर)।',
                  sympy_expression: '15',
                  sympy_verified: true,
                },
              },
            },
          },
        ],
      },
    ],
    summary: {
      one_screen_points_hi: [
        'First Law (Inertia): जब तक कोई असंतुलित External Force न लगे, वस्तु अपनी rest या Uniform Velocity की अवस्था बनाए रखती है।',
        'Mass ही Inertia का माप है — भारी वस्तु की अवस्था बदलना कठिन होता है।',
        'Second Law: Net Force संवेग (Momentum) परिवर्तन की दर के बराबर होता है: F = dp/dt = m × a।',
        'Impulse (J = F × Δt) बहुत कम समय में लगा बड़ा Force है, जो Δp के बराबर होता है।',
        'Third Law: प्रत्येक Action का बराबर व विपरीत Reaction दो अलग-अलग वस्तुओं पर लगता है, इसलिए वे कभी cancel नहीं होते।',
        'Equilibrium की शर्त: सभी forces का vector sum शून्य होना चाहिए (ΣF = 0)।',
      ],
      formula_sheet: [
        { name_en: 'Equilibrium / First Law', latex: '\\sum \\vec{F} = 0 \\implies \\vec{a} = 0', meaning_hi: 'कुल Net Force शून्य होने पर त्वरण शून्य।' },
        { name_en: 'Momentum', latex: '\\vec{p} = m \\vec{v}', meaning_hi: 'द्रव्यमान और वेग का गुणनफल (kg·m/s)।' },
        { name_en: "Newton's Second Law", latex: '\\vec{F}_{\\text{net}} = m\\vec{a}', meaning_hi: 'बल = द्रव्यमान × त्वरण (Newton)।' },
        { name_en: 'Impulse', latex: 'J = F \\cdot \\Delta t = \\Delta p', meaning_hi: 'आवेग = संवेग में कुल परिवर्तन (N·s)।' },
        { name_en: "Newton's Third Law", latex: '\\vec{F}_{AB} = -\\vec{F}_{BA}', meaning_hi: 'बराबर और विपरीत बल, भिन्न वस्तुओं पर।' },
      ],
    },
    flashcards: [
      {
        card_id: 'fc-01',
        front_hi: 'Inertia किस भौतिक राशि पर निर्भर करता है?',
        back_hi: 'केवल वस्तु के Mass (द्रव्यमान) पर। Mass जितना ज़्यादा होगा, Inertia भी उतना ज़्यादा होगा।',
        locked_terms: ['Inertia'],
      },
      {
        card_id: 'fc-02',
        front_hi: 'यदि किसी वस्तु की velocity constant हो, तो उस पर Net Force कितना होगा?',
        back_hi: 'शून्य (0 N)! क्योंकि constant velocity में Acceleration = 0 होता है, इसलिए F = m × 0 = 0।',
        locked_terms: ['Net Force', 'Acceleration'],
      },
      {
        card_id: 'fc-03',
        front_hi: 'कैच लेते समय खिलाड़ी हाथ पीछे क्यों खींचता है?',
        back_hi: 'हाथ पीछे खींचने से समय (Δt) बढ़ जाता है। चूँकि Impulse = F × Δt = Δp निश्चित है, इसलिए हाथ पर लगने वाला Force कम हो जाता है।',
        locked_terms: ['Impulse', 'Force'],
      },
      {
        card_id: 'fc-04',
        front_hi: 'Action और Reaction आपस में cancel क्यों नहीं होते?',
        back_hi: 'क्योंकि वे हमेशा दो अलग-अलग वस्तुओं पर लगते हैं। केवल एक ही वस्तु पर लगने वाले विपरीत forces cancel होते हैं।',
        locked_terms: ['Force'],
      },
      {
        card_id: 'fc-05',
        front_hi: '1 Newton (N) की परिभाषा क्या है?',
        back_hi: 'वह Force जो 1 kg की वस्तु में 1 m/s² का Acceleration उत्पन्न कर दे (1 N = 1 kg·m/s²)।',
        locked_terms: ['Force', 'Acceleration'],
      },
      {
        card_id: 'fc-06',
        front_hi: 'Equilibrium की स्थिति में क्या शून्य होता है — velocity या Acceleration?',
        back_hi: 'Acceleration हमेशा शून्य होता है। Velocity शून्य (rest) भी हो सकती है या constant (Uniform Velocity) भी।',
        locked_terms: ['Equilibrium', 'Acceleration', 'Uniform Velocity'],
      },
    ],
    doubt_bank: [
      {
        doubt_id: 'db-01',
        question_hi: 'Why don’t action and reaction forces cancel each other?',
        keywords: ['action', 'reaction', 'cancel', 'third law', 'न्यूटन', 'तृतीय नियम', 'रद्द'],
        answer_hi:
          'दो forces तभी एक-दूसरे को cancel करते हैं जब वे एक ही वस्तु (same body) पर लगें। लेकिन Action और Reaction हमेशा दो अलग-अलग वस्तुओं पर लगते हैं — जैसे घोड़े का बल गाड़ी पर, और गाड़ी का बल घोड़े पर। इसलिए वे कभी एक-दूसरे को रद्द नहीं कर सकते।',
        related_topic_id: 'topic-06-third-law',
        audio_path: 'audio/doubt_01.mp3',
      },
      {
        doubt_id: 'db-02',
        question_hi: 'Why does an object continue moving without a continuous force?',
        keywords: ['continuous force', 'constant velocity', 'inertia', 'first law', 'जड़त्व', 'लगातार बल'],
        answer_hi:
          'वस्तु में Inertia होता है — वह अपनी चलती हुई अवस्था को खुद से नहीं रोकती। धरती पर साइकिल या गेंद इसलिए रुकती है क्योंकि सड़क और हवा का Friction उस पर पीछे की ओर बल लगाते हैं। अगर Friction शून्य हो (जैसे अंतरिक्ष में), तो वस्तु बिना किसी लगातार Force के हमेशा Uniform Velocity से चलती रहेगी।',
        related_topic_id: 'topic-02-first-law',
        audio_path: 'audio/doubt_02.mp3',
      },
      {
        doubt_id: 'db-03',
        question_hi: 'What is the difference between mass and weight?',
        keywords: ['mass', 'weight', 'gravity', 'kg', 'newton', 'द्रव्यमान', 'भार'],
        answer_hi:
          'Mass वस्तु के अंदर पदार्थ की मात्रा है (मात्रक: kg) — यह हर जगह समान रहता है। Weight वह गुरुत्वाकर्षण Force है जिससे पृथ्वी वस्तु को खींचती है (W = m × g, मात्रक: Newton)। चाँद पर आपका Mass वही रहता है, पर Weight धरती का लगभग 1/6 हो जाता है।',
        related_topic_id: 'topic-03-inertia',
        audio_path: 'audio/doubt_03.mp3',
      },
      {
        doubt_id: 'db-04',
        question_hi: 'क्या शून्य velocity पर Acceleration शून्य होना ज़रूरी है?',
        keywords: ['zero velocity', 'acceleration', 'topmost point', 'वेग', 'त्वरण'],
        answer_hi:
          'नहीं! जब आप किसी गेंद को सीधा ऊपर फेंकते हैं, तो सबसे ऊँचे बिंदु पर पल भर के लिए उसकी velocity = 0 होती है, लेकिन पृथ्वी का गुरुत्वाकर्षण बल फिर भी लग रहा होता है, इसलिए Acceleration = 9.8 m/s² (नीचे) बना रहता है।',
        related_topic_id: 'topic-04-second-law',
        audio_path: 'audio/doubt_04.mp3',
      },
      {
        doubt_id: 'db-05',
        question_hi: 'Friction हमेशा नुकसानदायक होता है या ज़रूरी भी है?',
        keywords: ['friction', 'walking', 'necessary', 'घर्षण', 'चलना'],
        answer_hi:
          'Friction चलना, लिखना, ब्रेक लगाना और गाड़ी का मुड़ना संभव बनाता है। बिना Friction के हम चिकनी बर्फ़ पर पैर नहीं जमा सकते। इसलिए Friction एक "आवश्यक बुराई" (necessary evil) कहलाता है।',
        related_topic_id: 'topic-01-intro',
        audio_path: 'audio/doubt_05.mp3',
      },
      {
        doubt_id: 'db-06',
        question_hi: 'Normal Reaction हमेशा ऊपर की दिशा में ही लगता है क्या?',
        keywords: ['normal reaction', 'inclined plane', 'perpendicular', 'लंबवत'],
        answer_hi:
          'नहीं! Normal का मतलब है सतह से ठीक 90° (लंबवत)। यदि सतह सीधी है तो यह ऊपर लगेगा, पर यदि सतह तिरछी (inclined plane) है तो यह सतह से 90° तिरछा लगेगा। दीवार पर धक्का देने पर यह दीवार से बाहर क्षैतिज दिशा में लगता है।',
        related_topic_id: 'topic-03-inertia',
        audio_path: 'audio/doubt_06.mp3',
      },
    ],
    transcript_segments: [
      {
        segment_id: 'seg-01',
        start_sec: 0,
        end_sec: 12,
        text_original:
          'Welcome to Laws of Motion. Every object keeps its state of rest or uniform motion unless an external force acts on it.',
        text_hi:
          'गति के नियमों में आपका स्वागत है। हर वस्तु अपनी rest या Uniform Velocity की अवस्था बनाए रखती है, जब तक कोई External Force न लगे।',
        key_concept: 'Newton’s First Law',
      },
      {
        segment_id: 'seg-02',
        start_sec: 12,
        end_sec: 26,
        text_original:
          'This natural resistance to change is called Inertia. The heavier the object, the more inertia it possesses.',
        text_hi:
          'बदलाव का यही प्राकृतिक विरोध Inertia कहलाता है। वस्तु जितनी भारी होगी (mass ज़्यादा), उसका Inertia उतना अधिक होगा।',
        key_concept: 'Inertia',
      },
      {
        segment_id: 'seg-03',
        start_sec: 26,
        end_sec: 40,
        text_original:
          'In everyday life, objects stop because of friction—not because they run out of force. Zero net force means zero acceleration.',
        text_hi:
          'रोज़मर्रा की ज़िंदगी में वस्तुएँ Friction के कारण रुकती हैं, इसलिए नहीं कि बल खत्म हो गया। शून्य Net Force का मतलब शून्य Acceleration है।',
        key_concept: 'Net Force',
      },
      {
        segment_id: 'seg-04',
        start_sec: 40,
        end_sec: 55,
        text_original:
          'Check the free-body diagram below: when Normal Reaction balances Weight and Push balances Friction, the block is in Equilibrium.',
        text_hi:
          'नीचे Free-Body Diagram देखें: जब Normal Reaction भार को संतुलित करे और धक्का Friction को, तो ब्लॉक Equilibrium में होता है।',
        key_concept: 'Equilibrium',
      },
    ],
  },
  validation_report: {
    sympy_total_checks: 6,
    sympy_passed_checks: 6,
    sympy_pass_rate: 100,
    term_lock_total_checks: 18,
    term_lock_passed_checks: 18,
    term_lock_pass_rate: 100,
    avg_words_per_sentence_simplified: 13.4,
    avg_words_per_sentence_exam_ready: 19.2,
    compile_time_sec: 14.2,
    original_pdf_kb: 4280,
    bundle_zip_kb: 642,
    audio_total_kb: 498,
    warnings: [],
  },
}
