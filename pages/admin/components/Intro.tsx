import React, { useState, useEffect } from 'react';

// --- Icons Components (Inline SVGs to avoid dependencies) ---
const Icons = {
  Warning: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
  Check: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
  Ban: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-600 opacity-20 absolute top-2 left-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
    </svg>
  ),
  ArrowUp: () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
    </svg>
  ),
  Users: () => <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
  Chart: () => <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
};

// --- Helper Components ---

const GlassPanel = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-white/70 backdrop-blur-xl border border-white/60 shadow-xl rounded-3xl p-6 md:p-10 mb-8 relative overflow-hidden ${className}`}>
    {children}
  </div>
);

const SectionTitle = ({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) => (
  <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-6 flex items-center gap-3 border-b-4 border-blue-500 pb-2 w-fit">
    {icon}
    {children}
  </h2>
);

const SubTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-xl font-bold text-blue-800 mt-8 mb-4 border-r-4 border-blue-400 pr-3">
    {children}
  </h3>
);

const ListItem = ({ children }: { children: React.ReactNode }) => (
  <li className="flex items-start gap-3 mb-3 text-slate-700 relative pb-2 border-b border-dashed border-slate-200 last:border-0">
    <span className="mt-1 flex-shrink-0"><Icons.Check /></span>
    <span>{children}</span>
  </li>
);

const KPICard = ({ value, label, sub }: { value: string; label: string; sub: string }) => (
  <div className="bg-white/80 p-6 rounded-2xl border border-slate-100 text-center transform transition hover:-translate-y-1 hover:shadow-lg">
    <div className="text-4xl font-extrabold text-blue-600 mb-2 leading-none">{value}</div>
    <div className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-2">{label}</div>
    <div className="text-xs text-slate-500">{sub}</div>
  </div>
);

const Intro: React.FC = () => {
  const [showScroll, setShowScroll] = useState(false);

  useEffect(() => {
    const checkScroll = () => {
      if (!showScroll && window.pageYOffset > 400) {
        setShowScroll(true);
      } else if (showScroll && window.pageYOffset <= 400) {
        setShowScroll(false);
      }
    };
    window.addEventListener('scroll', checkScroll);
    return () => window.removeEventListener('scroll', checkScroll);
  }, [showScroll]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-[#f0f9ff] to-[#e1eaf5] font-sans text-slate-800 pb-20 selection:bg-blue-200">
      {/* Font Loader */}
      <style>
        {`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800&display=swap');
          body { font-family: 'Cairo', sans-serif; }`}
      </style>

      <div className="max-w-7xl mx-auto px-4 py-10 md:py-16">
        
        {/* --- Header --- */}
        <GlassPanel className="text-center border-t-8 border-t-blue-600">
          <div className="text-blue-500 font-semibold tracking-[0.2em] mb-2 text-sm md:text-base">ضيافة الرقمية | OPERATIONAL MANUAL</div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4">الدلـيل التشغيلي الشـامل</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-6">
            المرجع الموحد للسياسات، الإجراءات، معايير الأداء، والهيكل التنظيمي.
            <br />
            <span className="text-red-600 font-bold text-sm bg-red-50 px-3 py-1 rounded-full mt-2 inline-block border border-red-100">
              نسخة للإدارة التنفيذية والتشغيل - سري للغاية
            </span>
          </p>
          <div className="inline-flex justify-center gap-4 text-xs md:text-sm font-mono text-slate-500 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
            <span>الإصدار: 2.0 (Expanded)</span>
            <span>|</span>
            <span>التحديث: 15/12/2025</span>
          </div>
        </GlassPanel>

        {/* --- Section 1: Governance --- */}
        <GlassPanel>
          <div className="bg-red-50 border-r-4 border-red-600 p-6 rounded-xl mb-8 relative overflow-hidden">
            <Icons.Ban />
            <div className="relative z-10">
              <p className="text-red-700 text-sm md:text-base leading-relaxed">
                يمنع منعاً باتاً اعتماد أي سعر، خصم، اتفاق، أو تحديث بناءً على مكالمة هاتفية أو حديث جانبي.
                <br />
                <em className="font-bold opacity-90">"المعلومة غير المكتوبة في القنوات الرسمية = معلومة غير موجودة."</em>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <SubTitle>سياسات التسعير والخصومات</SubTitle>
              <ul className="mt-4 space-y-2">
                <ListItem>الأسعار المثبتة في النظام هي الأسعار النهائية.</ListItem>
                <ListItem><strong>صلاحية الخصم:</strong> لا يملك أي موظف مبيعات صلاحية منح خصم دون موافقة كتابية.</ListItem>
                <ListItem><strong>الحد الأدنى (MOQ):</strong> ملزم ولا يتم كسره إلا لعملاء VIP بتصريح خاص.</ListItem>
              </ul>
            </div>
            <div>
              <SubTitle>التوثيق القانوني للعميل</SubTitle>
              <ul className="mt-4 space-y-2">
                <ListItem><strong>مطلوبات:</strong> صورة السجل التجاري والبطاقة الضريبية قبل إنشاء الطلب.</ListItem>
                <ListItem><strong>الموقع:</strong> رابط Google Maps دقيق + وصف كتابي.</ListItem>
                <ListItem><strong>إيصال الاستلام (POD):</strong> وثيقة قانونية مقدسة لحفظ الحقوق.</ListItem>
              </ul>
            </div>
          </div>
        </GlassPanel>

        {/* --- Section 2: Sales --- */}
        <GlassPanel>
          <SectionTitle icon={<Icons.Users />}>2. إدارة المبيعات (Sales Dept)</SectionTitle>
          <p className="mb-6">المحرك الرئيسي للإيرادات. التركيز هنا على "الإنتاجية" و"النتائج الرقمية".</p>

          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm mb-10">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-300 text-white">
                <tr>
                  <th className="p-4 font-bold">الدور الوظيفي</th>
                  <th className="p-4 font-bold">المهام الرئيسية (Job Description)</th>
                  <th className="p-4 font-bold">KPIs اليومية</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                <tr className="hover:bg-blue-50/50 transition">
                  <td className="p-4 font-bold text-blue-900">مدير المبيعات</td>
                  <td className="p-4 text-slate-600">التخطيط الاستراتيجي، إدارة كبار العملاء (Key Accounts)، ومتابعة التحصيل.</td>
                  <td className="p-4 font-mono text-blue-600 font-bold bg-blue-50">5 زيارات + 10 مكالمات</td>
                </tr>
                <tr className="hover:bg-blue-50/50 transition">
                  <td className="p-4 font-bold text-blue-900">مبيعات ميدانية</td>
                  <td className="p-4 text-slate-600">المسح الميداني، فتح عملاء جدد، إغلاق الصفقات، التحصيل الروتيني.</td>
                  <td className="p-4 font-mono text-blue-600 font-bold bg-blue-50">15 زيارة + 10 مكالمات</td>
                </tr>
                <tr className="hover:bg-blue-50/50 transition">
                  <td className="p-4 font-bold text-blue-900">المبيعات الهاتفية</td>
                  <td className="p-4 text-slate-600">Lead Generation، تنسيق مواعيد للفريق الميداني، إعادة تنشيط العملاء.</td>
                  <td className="p-4 font-mono text-blue-600 font-bold bg-blue-50">50 مكالمة + 3 مواعيد</td>
                </tr>
              </tbody>
            </table>
          </div>

          <SubTitle>الروتين التشغيلي اليومي</SubTitle>
          <div className="relative border-r-2 border-blue-200 mr-4 md:mr-6 my-6 space-y-8 pr-8">
            <div className="relative">
              <div className="absolute -right-[41px] top-1 w-4 h-4 bg-white border-4 border-blue-500 rounded-full"></div>
              <h4 className="font-bold text-slate-800 text-lg">09:00 ص - اجتماع الصباح (Briefing)</h4>
              <p className="text-slate-500 text-sm">مراجعة خطة اليوم، المشاكل العالقة، وتوزيع المناطق (15 دقيقة).</p>
            </div>
            <div className="relative">
              <div className="absolute -right-[41px] top-1 w-4 h-4 bg-white border-4 border-blue-500 rounded-full"></div>
              <h4 className="font-bold text-slate-800 text-lg">09:30 ص - الانطلاق الميداني</h4>
              <p className="text-slate-500 text-sm">بدء تنفيذ الزيارات والمكالمات. تحديث النظام لحظياً بعد كل زيارة.</p>
            </div>
            <div className="relative">
              <div className="absolute -right-[41px] top-1 w-4 h-4 bg-white border-4 border-blue-500 rounded-full"></div>
              <h4 className="font-bold text-slate-800 text-lg">04:30 م - المراجعة والإغلاق</h4>
              <p className="text-slate-500 text-sm">اجتماع سريع مع المدير: كم بعت اليوم؟ ما المعوقات؟ رفع الطلبات.</p>
            </div>
          </div>
        </GlassPanel>

        {/* --- Section 3: Operations --- */}
        <GlassPanel>
          <SectionTitle icon={<Icons.Chart />}>3. العمليات واللوجستيات (Operations)</SectionTitle>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <SubTitle>سير العمل التفصيلي (SOP)</SubTitle>
              <div className="space-y-4 mt-4">
                {[
                  { step: "1", title: "التدقيق المالي", desc: "مراجعة المديونية والتحويل البنكي -> اعتماد (Processing)." },
                  { step: "2", title: "التوجيه (Routing)", desc: "تحديد مصدر التوريد (مخزون أم مورد؟) -> إصدار أمر الشراء (PO)." },
                  { step: "3", title: "التنسيق اللوجستي", desc: "تأكيد الموعد مع العميل قبل 24 ساعة. إرسال بوليصة الشحن." },
                  { step: "4", title: "Last Mile", desc: "تسليم البضاعة، فحص ظاهري، وتوقيع العميل على الإيصال." }
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-4 bg-white/60 rounded-xl border border-white">
                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold flex-shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-800">{item.title}</h5>
                      <p className="text-sm text-slate-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="bg-yellow-50 border-r-4 border-yellow-400 p-5 rounded-xl mb-6 text-yellow-800">
                <h4 className="font-bold mb-2 text-yellow-900">اتفاقيات مستوى الخدمة (SLAs)</h4>
                <ul className="text-sm space-y-2 list-disc list-inside">
                  <li><strong>معالجة الطلب:</strong> خلال 3 ساعات.</li>
                  <li><strong>الرد على التوافر:</strong> 24 ساعة كحد أقصى.</li>
                  <li><strong>التوصيل القياسي:</strong> 2-3 أيام عمل.</li>
                </ul>
              </div>

              <div className="bg-red-50 border-r-4 border-red-500 p-5 rounded-xl text-red-900">
                <h4 className="font-bold mb-2 flex items-center gap-2"><Icons.Warning /> بروتوكول التأخير</h4>
                <p className="text-xs mb-2 font-semibold">في حال تأخر المورد/السائق:</p>
                <ol className="text-sm space-y-1 list-decimal list-inside">
                  <li>إبلاغ العميل هاتفياً فوراً.</li>
                  <li>تحديد موعد جديد ومؤكد.</li>
                  <li>تسجيل Incident Report.</li>
                </ol>
              </div>
            </div>
          </div>
        </GlassPanel>

        {/* --- Section 4: Supply Chain --- */}
        <GlassPanel>
          <SectionTitle>4. إدارة الفئات والخدمات (Category Mgmt)</SectionTitle>
          <p className="mb-6 text-slate-600">مسؤولية توفير المنتجات، التفاوض، وإدارة العلاقات.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <KPICard value="5" label="موردين جدد" sub="يومياً (استقطاب وتسجيل)" />
            <KPICard value="2h" label="سرعة الرد" sub="على طلبات التسعير الداخلية" />
            <KPICard value="30" label="يوم تسهيلات" sub="الهدف التفاوضي (آجل)" />
          </div>

          <SubTitle>سياسة اعتماد الموردين</SubTitle>
          <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ListItem>السعر التنافسي (مقارنة بـ 3 موردين).</ListItem>
              <ListItem>الملاءة المالية والمرونة (الدفع الآجل).</ListItem>
              <ListItem>القدرة اللوجستية (الالتزام بالمواعيد).</ListItem>
              <ListItem>الجودة (فحص عينة قبل التعميد).</ListItem>
            </ul>
          </div>
        </GlassPanel>

        {/* --- Section 5: Finance --- */}
        <GlassPanel>
          <SectionTitle>5. السياسات المالية والائتمان</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div>
              <SubTitle>شروط البيع الآجل</SubTitle>
              <ul className="mt-4 space-y-3">
                <li className="flex justify-between border-b pb-2">
                  <span>الحد الأقصى المبدئي</span>
                  <span className="font-mono font-bold text-blue-700">15,000 ر.س</span>
                </li>
                <li className="flex justify-between border-b pb-2">
                  <span>فترة السداد</span>
                  <span className="font-mono font-bold text-blue-700">30 يوماً (Net 30)</span>
                </li>
                <li className="text-sm text-slate-600 mt-2 bg-slate-100 p-3 rounded">
                  <strong>التدرج:</strong> لا يمنح العميل الحد الأقصى فوراً. يبدأ بـ 5000 ثم يرتفع بناءً على الالتزام.
                </li>
              </ul>
            </div>
            
            <div>
              <SubTitle>إجراءات التحصيل (Collection)</SubTitle>
              <div className="space-y-3 mt-4 text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-24 font-bold text-slate-500">قبل 3 أيام:</span>
                  <span className="flex-1 bg-green-50 text-green-700 px-3 py-1 rounded">إشعار تذكيري للعميل.</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-24 font-bold text-slate-500">يوم الاستحقاق:</span>
                  <span className="flex-1 bg-blue-50 text-blue-700 px-3 py-1 rounded">اتصال هاتفي مباشر.</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-24 font-bold text-slate-500">تأخير 7 أيام:</span>
                  <span className="flex-1 bg-orange-50 text-orange-700 px-3 py-1 rounded">إيقاف التوريد (Hold).</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-24 font-bold text-slate-500">تأخير 30 يوم:</span>
                  <span className="flex-1 bg-red-50 text-red-700 px-3 py-1 rounded">إجراء قانوني / قائمة سوداء.</span>
                </div>
              </div>
            </div>
          </div>
        </GlassPanel>

        {/* --- Section 6: RACI --- */}
        <GlassPanel>
          <SectionTitle>6. مصفوفة المسؤوليات (RACI)</SectionTitle>
          <p className="text-sm text-slate-500 mb-4">توضيح من يفعل ماذا (قابل للتحديث دورياً).</p>
          
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm text-right bg-white">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-4 border-b">المهمة</th>
                  <th className="p-4 border-b">المسؤول الأول (Accountable)</th>
                  <th className="p-4 border-b">الدعم (Support)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 font-medium">قيادة المبيعات</td>
                  <td className="p-4 font-bold text-blue-600">إسلام سيف</td>
                  <td className="p-4 text-slate-500">كريم</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">المبيعات الميدانية</td>
                  <td className="p-4 font-bold text-blue-600">مؤمن / محمد شعبان</td>
                  <td className="p-4 text-slate-500">إسلام</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">سلاسل الإمداد</td>
                  <td className="p-4 font-bold text-blue-600">دنيا</td>
                  <td className="p-4 text-slate-500">أحمد نبيل</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">العمليات واللوجستيات</td>
                  <td className="p-4 font-bold text-blue-600">كريم / عاطف</td>
                  <td className="p-4 text-slate-500">دنيا</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">المبيعات الهاتفية</td>
                  <td className="p-4 font-bold text-blue-600">سارة</td>
                  <td className="p-4 text-slate-500">أحمد نبيل</td>
                </tr>
              </tbody>
            </table>
          </div>
        </GlassPanel>

        {/* Footer */}
        <div className="text-center text-slate-400 text-sm mt-12 pb-8">
          <p>جميع الحقوق محفوظة © ضيافة الرقمية 2025</p>
          <p className="mt-2">يتم نشر أي تعديل عبر قناة "التحديثات التشغيلية" الرسمية.</p>
        </div>

      </div>

      {/* Scroll to Top Button */}
      {showScroll && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-8 left-8 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-2xl transition-all z-50 flex items-center justify-center"
          aria-label="Scroll to top"
        >
          <Icons.ArrowUp />
        </button>
      )}
    </div>
  );
};

export default Intro;