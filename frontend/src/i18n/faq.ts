export interface FaqItem { cat: string; q: string; a: string }
export const FAQ: Record<"en" | "hi", FaqItem[]> = {
  en: [
    { cat: "Bond valuation", q: "What is a clean price versus a dirty price?", a: "The clean price excludes accrued interest; the dirty price is what a buyer actually pays: clean price plus the interest accrued since the last coupon." },
    { cat: "Bond valuation", q: "Why is valuing illiquid bonds hard?", a: "They trade rarely, so the last traded price may be stale. The model combines that price with coupon, maturity, rating, benchmark yield and liquidity to estimate today's fair value." },
    { cat: "Machine learning", q: "Which model produces the price?", a: "Linear regression, random forest and XGBoost are compared on chronologically later data; the one with the lowest error is served. See the Model page for the comparison." },
    { cat: "Machine learning", q: "Is the model trained on real market data?", a: "Not in this MVP. It is trained on clearly labelled synthetic data, so reported accuracy shows the pipeline works, not how it would perform on real trades." },
    { cat: "Prediction uncertainty", q: "What does a 90% prediction interval mean?", a: "Across bonds similar to those in the calibration data, about 90% of true prices fall inside such intervals. It is not a 90% probability for one individual bond." },
    { cat: "Prediction uncertainty", q: "Why are intervals wider for illiquid bonds?", a: "Prices of rarely traded bonds are noisier, so the calibration is done separately per liquidity bucket, giving wider intervals where errors are larger." },
    { cat: "Account security", q: "How are passwords and sessions protected?", a: "Passwords are hashed with Argon2id. Sessions use HttpOnly cookies with short-lived tokens, rotating refresh tokens and CSRF protection." },
    { cat: "Data uploads", q: "What CSV format can I upload?", a: "Use the template on the Bulk page: up to 500 rows and 1 MB, UTF-8, with only the documented columns. Rows that fail validation are reported with the reason." },
    { cat: "Platform usage", q: "Can I export my results?", a: "Yes. History has an export button that downloads your valuations as CSV; cells that could be read as spreadsheet formulas are neutralised." },
  ],
  hi: [
    { cat: "बॉन्ड मूल्यांकन", q: "क्लीन प्राइस और डर्टी प्राइस में क्या अंतर है?", a: "क्लीन प्राइस में अर्जित ब्याज शामिल नहीं होता; डर्टी प्राइस वह है जो खरीदार वास्तव में चुकाता है, यानी क्लीन प्राइस और पिछले कूपन के बाद का अर्जित ब्याज।" },
    { cat: "बॉन्ड मूल्यांकन", q: "अलिक्विड बॉन्ड का मूल्यांकन कठिन क्यों है?", a: "इनमें ट्रेड कम होते हैं, इसलिए अंतिम ट्रेड मूल्य पुराना हो सकता है। मॉडल उसे कूपन, परिपक्वता, रेटिंग, बेंचमार्क यील्ड और लिक्विडिटी के साथ जोड़कर आज का उचित मूल्य आँकता है।" },
    { cat: "मशीन लर्निंग", q: "कीमत कौन-सा मॉडल तय करता है?", a: "लीनियर रिग्रेशन, रैंडम फ़ॉरेस्ट और XGBoost की तुलना समय-क्रम में बाद के डेटा पर होती है; सबसे कम त्रुटि वाला मॉडल उपयोग होता है। तुलना मॉडल पेज पर देखें।" },
    { cat: "मशीन लर्निंग", q: "क्या मॉडल असली बाज़ार डेटा पर प्रशिक्षित है?", a: "इस MVP में नहीं। यह साफ़ तौर पर चिह्नित सिंथेटिक डेटा पर प्रशिक्षित है, इसलिए दिखाई गई सटीकता केवल पाइपलाइन की कार्यक्षमता दर्शाती है, असली ट्रेड पर प्रदर्शन नहीं।" },
    { cat: "अनुमान की अनिश्चितता", q: "90% अनुमान-अंतराल का क्या अर्थ है?", a: "कैलिब्रेशन डेटा जैसे बॉन्ड्स में लगभग 90% सही कीमतें ऐसे अंतराल के भीतर आती हैं। यह किसी एक बॉन्ड के लिए 90% संभावना नहीं है।" },
    { cat: "खाता सुरक्षा", q: "पासवर्ड और सेशन कैसे सुरक्षित रहते हैं?", a: "पासवर्ड Argon2id से हैश किए जाते हैं। सेशन HttpOnly कुकी, अल्पकालिक टोकन, बदलते रिफ्रेश टोकन और CSRF सुरक्षा का उपयोग करते हैं।" },
    { cat: "डेटा अपलोड", q: "कौन-सा CSV फ़ॉर्मैट अपलोड कर सकते हैं?", a: "बल्क पेज का टेम्पलेट उपयोग करें: अधिकतम 500 पंक्तियाँ और 1 MB, UTF-8, केवल दस्तावेज़ित कॉलम। विफल पंक्तियों का कारण बताया जाता है।" },
  ],
};
