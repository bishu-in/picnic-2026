
# পিকনিক ২০২৬ – Live Mobile App (PWA)

এই প্রজেক্টটি আপনার আপলোড করা `পিকনিক ২০২৬.xlsx` শিটের কাঠামো ধরে তৈরি করা হয়েছে। এতে ১৬ জন সদস্য, প্রত্যেকের ₹৭০০ লক্ষ্য, জমা এবং খরচের লাইভ তালিকা রয়েছে। অ্যাডমিন লগইন করে জমা/খরচ যোগ করবেন; অন্যরা লগইন ছাড়াই দেখতে পারবেন।

## গুরুত্বপূর্ণ
আমি এখানে অ্যাপের সোর্স কোড ও ডেটাবেস সেটআপ তৈরি করেছি। লাইভ চালু করতে আপনার নিজের Supabase ও hosting account-এ একবার সেটআপ করতে হবে। Supabase-এর free tier এবং Cloudflare Pages ব্যবহার করা যায়, তবে তাদের বর্তমান free-tier সীমা প্রযোজ্য।

## ১) Supabase database
1. https://supabase.com এ একটি নতুন project খুলুন।
2. SQL Editor-এ `database.sql`-এর সম্পূর্ণ কোড paste করে Run করুন।
3. Project Settings → API থেকে Project URL এবং anon/public key কপি করুন।
4. Authentication → Users থেকে Admin-এর ইমেইল/পাসওয়ার্ড দিয়ে একজন user তৈরি করুন।
5. ওই user-এর `app_metadata`-তে `{"role":"admin"}` সেট করুন (Supabase Dashboard-এর user management / custom claims পদ্ধতি ব্যবহার করে)। শুধু user metadata নয়, app_metadata-তেই role দিতে হবে, যাতে সাধারণ ব্যবহারকারী নিজে admin হতে না পারেন।

## ২) লোকাল সেটআপ
1. Node.js ইনস্টল করুন।
2. এই ফোল্ডারে `.env.example` কপি করে `.env` নাম দিন।
3. `.env`-এ লিখুন:
   `VITE_SUPABASE_URL=আপনার Project URL`
   `VITE_SUPABASE_ANON_KEY=আপনার anon/public key`
4. Terminal-এ চালান:
   `npm install`
   `npm run dev`

## ৩) অনলাইনে প্রকাশ
GitHub-এ এই ফোল্ডার upload করে Cloudflare Pages-এ Connect to Git করুন।
- Framework preset: Vite
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables: উপরের দুইটি VITE_SUPABASE_... মান।
তারপর Cloudflare Pages URL মোবাইলের Chrome-এ খুলে Add to Home screen চাপুন।

## নিরাপত্তা
- anon/public key browser-এ থাকা স্বাভাবিক; database-এর RLS policies-ই লেখার অনুমতি নিয়ন্ত্রণ করে।
- Admin-এর role অবশ্যই `app_metadata.role=admin` হতে হবে।
- Admin-এর password কাউকে দেবেন না।
- সাধারণ ব্যবহারকারীরা ডেটা দেখতে পারবেন; এই সংস্করণে public read চালু আছে।
- ₹৭০০ সদস্যপ্রতি লক্ষ্য হিসাব দেখানো হয়; প্রয়োজন হলে অ্যাপের কোডে বদলানো যাবে।

## শিট থেকে নেওয়া প্রাথমিক তথ্য
সদস্য ১৬ জন। শিটে দেখা জমা: বাপি দাঁ ₹৭০০; তাপস সহিস ₹৫০০; হাবু মাহাত ₹৫০০; সন্তোষ মাহাত ₹৫০০; বৃহস্পতি মাহাত ₹৫০০; প্রদ্যুত মহাপাত্র ₹৫০০; আদালত মাহাত ₹৫০০; সত্যজিৎ মন্ডল ₹৫০০। খরচ: মুরগী কেনা এডভান্স ₹৫০০, গ্যাসের এডভান্স ₹২০০। শিটের সারাংশে মোট জমা ₹৪,২০০, মোট খরচ ₹৭০০, সঞ্চয় ₹৩,৫০০ দেখানো আছে। (সদস্যদের টেবিলের পরিমাণ ও সারাংশের মধ্যে অমিল থাকলে মূল শিট মিলিয়ে নেবেন।)
