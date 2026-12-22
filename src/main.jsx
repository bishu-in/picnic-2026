import React, {useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {RefreshCw, LogIn, LogOut, Plus, Users, Wallet, Receipt, Search, Wifi, WifiOff, FileDown, Settings} from 'lucide-react';
import './style.css';

const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase=url&&key?createClient(url,key):null;
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');

const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({
'&':'&',
'<':'<',
'>':'>',
'"':'"',
"'":'&#39;'
}[c]));

function App(){
const [members,setMembers]=useState([]);
const [tx,setTx]=useState([]);
const [session,setSession]=useState(null);
const [isAdmin,setIsAdmin]=useState(false);

const [email,setEmail]=useState('');
const [password,setPassword]=useState('');
const [loginOpen,setLoginOpen]=useState(false);

const [tab,setTab]=useState('members');
const [search,setSearch]=useState('');
const [loading,setLoading]=useState(true);
const [online,setOnline]=useState(false);
const [error,setError]=useState('');

const [form,setForm]=useState({
kind:'payment',
member_id:'',
amount:'',
description:''
});

const [newMember,setNewMember]=useState('');
const [targetAmount,setTargetAmount]=useState(700);
const [targetInput,setTargetInput]=useState('700');

async function load(){
if(!supabase){
setLoading(false);
return;
}

setLoading(true);

const [m,t,s]=await Promise.all([
supabase.from('members').select('').order('serial'),
supabase.from('transactions').select('').order('created_at',{ascending:false}),
supabase.from('picnic_settings').select('target_amount').eq('id',1).maybeSingle()
]);

if(m.error||t.error||s.error){
setError(m.error?.message||t.error?.message||s.error?.message);
}else{
setMembers(m.data||[]);
setTx(t.data||[]);

const amount=Number(s.data?.target_amount??700);
setTargetAmount(amount);
setTargetInput(String(amount));
}

setLoading(false);
}

useEffect(()=>{
if(!supabase){
setLoading(false);
return;
}

supabase.auth.getSession().then(({data})=>{
setSession(data.session);
setIsAdmin(data.session?.user?.app_metadata?.role==='admin');
});

const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{
setSession(s);
setIsAdmin(s?.user?.app_metadata?.role==='admin');
});

load();

const ch=supabase.channel('live-picnic')
.on('postgres_changes',{event:'',schema:'public',table:'members'},load)
.on('postgres_changes',{event:'',schema:'public',table:'transactions'},load)
.on('postgres_changes',{event:'*',schema:'public',table:'picnic_settings'},load)
.subscribe(s=>setOnline(s==='SUBSCRIBED'));

return()=>{
subscription.unsubscribe();
supabase.removeChannel(ch);
};
},[]);

const totals=useMemo(()=>{
const income=tx.filter(x=>x.type==='payment').reduce((a,x)=>a+Number(x.amount),0);
const expense=tx.filter(x=>x.type==='expense').reduce((a,x)=>a+Number(x.amount),0);

return {
income,
expense,
balance:income-expense
};
},[tx]);

const paidFor=id=>tx
.filter(x=>x.type==='payment'&&x.member_id===id)
.reduce((a,x)=>a+Number(x.amount),0);

const filtered=members.filter(m=>
m.name.toLowerCase().includes(search.toLowerCase())
);

async function signIn(e){
e.preventDefault();
setError('');

const {data,error}=await supabase.auth.signInWithPassword({
email,
password
});

if(error){
setError(error.message);
}else{
setSession(data.session);
setIsAdmin(data.session.user.app_metadata?.role==='admin');
setLoginOpen(false);
setPassword('');
}
}

async function signOut(){
await supabase.auth.signOut();
setSession(null);
setIsAdmin(false);
}

async function addMember(e){
e.preventDefault();
setError('');

const serial=members.reduce(
(n,m)=>Math.max(n,Number(m.serial)||0),0
)+1;

const {error}=await supabase.from('members').insert({
serial,
name:newMember.trim()
});

if(error){
setError(error.message);
}else{
setNewMember('');
await load();
}
}

async function deleteTransaction(id){
if(!confirm('এই লেনদেনটি স্থায়ীভাবে মুছে ফেলবেন?'))return;

const {error}=await supabase.from('transactions').delete().eq('id',id);

if(error)setError(error.message);
else await load();
}

async function deleteMember(id,name){
if(!confirm(name+' সদস্যকে মুছে ফেলবেন? তার জমার রেকর্ড থাকলে সেটি আগে মুছতে হবে।'))return;

const {error}=await supabase.from('members').delete().eq('id',id);

if(error)setError(error.message);
else await load();
}

async function addEntry(e){
e.preventDefault();
setError('');

const payload={
type:form.kind,
amount:Number(form.amount),
description:form.description.trim()
};

if(form.kind==='payment'){
payload.member_id=form.member_id||null;
}

const {error}=await supabase.from('transactions').insert(payload);

if(error){
setError(error.message);
}else{
setForm({...form,amount:'',description:''});
await load();
}
}

async function saveTarget(e){
e.preventDefault();
setError('');

const amount=Number(targetInput);

if(!Number.isFinite(amount)||amount<=0){
setError('লক্ষ্যমাত্রা সঠিকভাবে লিখুন।');
return;
}

const {error}=await supabase
.from('picnic_settings')
.update({target_amount:amount})
.eq('id',1);

if(error){
setError(error.message);
}else{
setTargetAmount(amount);
setTargetInput(String(amount));
await load();
alert('সদস্য-পিছু লক্ষ্যমাত্রা আপডেট হয়েছে।');
}
}

function downloadPDF(){
if(!isAdmin)return;

const w=window.open('','_blank');

if(!w){
setError('PDF তৈরির জন্য ব্রাউজারে পপ-আপ অনুমতি দিন।');
return;
}

const memberRows=members.map(m=>{
const paid=paidFor(m.id);
const due=Math.max(0,targetAmount-paid);

return `<tr>
<td>${escapeHtml(m.serial)}</td>
<td>${escapeHtml(m.name)}</td>
<td>${escapeHtml(money(paid))}</td>
<td>${escapeHtml(money(due))}</td>

   </tr>`;
  }).join('');const expenseRows=tx.filter(x=>x.type==='expense').map(x=>`

   <tr>
    <td>${escapeHtml(x.description||'খরচ')}</td>
    <td>${escapeHtml(new Date(x.created_at).toLocaleDateString('bn-IN'))}</td>
    <td>${escapeHtml(money(x.amount))}</td>
   </tr>
  `).join('');const paymentRows=tx.filter(x=>x.type==='payment').map(x=>{
const member=members.find(m=>m.id===x.member_id);

return `<tr>
<td>${escapeHtml(member?.name||'অজ্ঞাত সদস্য')}</td>
<td>${escapeHtml(x.description||'সদস্যের জমা')}</td>
<td>${escapeHtml(new Date(x.created_at).toLocaleDateString('bn-IN'))}</td>
<td>${escapeHtml(money(x.amount))}</td>

   </tr>`;
  }).join('');w.document.write(`

   <!DOCTYPE html>   <html lang="bn">
   <head>
    <meta charset="UTF-8">
    <title>পিকনিক ২০২৬ - হিসাব রিপোর্ট</title><style>
 body{font-family:Arial,sans-serif;color:#222;padding:25px}
 h1,h2{text-align:center}
 h1{margin-bottom:5px}
 .date{text-align:center;color:#555;margin-bottom:25px}
 .summary{display:flex;justify-content:space-around;gap:12px;margin:20px 0}
 .box{border:1px solid #aaa;padding:12px;text-align:center;flex:1}
 .box b{display:block;font-size:19px;margin-top:8px}
 table{width:100%;border-collapse:collapse;margin:15px 0 25px}
 th,td{border:1px solid #aaa;padding:8px;text-align:left}
 th{background:#eee}
 h2{text-align:left;margin-top:28px}
 .footer{text-align:center;margin-top:35px;font-size:12px;color:#555}
 @media print{body{padding:0}}
</style>

   </head>   <body>
    <h1>পিকনিক ২০২৬</h1><div class="date">
 জমা – খরচের সম্পূর্ণ হিসাব |
 রিপোর্ট: ${escapeHtml(new Date().toLocaleString('bn-IN'))}
</div>

<div class="summary">
 <div class="box">মোট জমা<b>${escapeHtml(money(totals.income))}</b></div>
 <div class="box">মোট খরচ<b>${escapeHtml(money(totals.expense))}</b></div>
 <div class="box">বর্তমান সঞ্চয়<b>${escapeHtml(money(totals.balance))}</b></div>
</div>

<p><b>সদস্য-পিছু লক্ষ্যমাত্রা:</b> ${escapeHtml(money(targetAmount))}</p>

<h2>সদস্যদের জমার হিসাব</h2>

<table>
 <thead>
  <tr>
   <th>ক্রমিক</th>
   <th>সদস্যের নাম</th>
   <th>মোট জমা</th>
   <th>বাকি</th>
  </tr>
 </thead>
 <tbody>${memberRows}</tbody>
</table>

<h2>জমার বিস্তারিত</h2>

<table>
 <thead>
  <tr>
   <th>সদস্য</th>
   <th>বিবরণ</th>
   <th>তারিখ</th>
   <th>টাকা</th>
  </tr>
 </thead>
 <tbody>${paymentRows}</tbody>
</table>

<h2>খরচের বিস্তারিত</h2>

<table>
 <thead>
  <tr>
   <th>বিবরণ</th>
   <th>তারিখ</th>
   <th>টাকা</th>
  </tr>
 </thead>
 <tbody>${expenseRows}</tbody>
</table>

<div class="footer">পিকনিক ২০২৬ · হিসাব রিপোর্ট</div>

   </body>
   </html>
  `);w.document.close();
w.focus();
setTimeout(()=>w.print(),500);
}

if(!supabase){
return <main className="setup">

   <h1>পিকনিক ২০২৬</h1>
   <h2>সেটআপ বাকি আছে</h2>
   <p>প্রজেক্টের .env.example ফাইলে Supabase URL এবং anon key বসিয়ে অ্যাপ চালু করুন। বিস্তারিত README.md-এ আছে।</p>
  </main>;
 }return <main className="wrap">

  <header>
   <div>
    <div className="eyebrow">বার্ষিক পিকনিক</div>
    <h1>পিকনিক ২০২৬</h1>
    <p>জমা – খরচের লাইভ হিসাব</p>
   </div>   <div className="head-actions">
    <span className="live">
     {online?<Wifi size={16}/>:<WifiOff size={16}/>}
     {online?'লাইভ':'সংযোগ হচ্ছে'}
    </span>{isAdmin?
 <button className="ghost" onClick={signOut}>
  <LogOut size={16}/> লগআউট
 </button>:
 <button className="ghost" onClick={()=>setLoginOpen(true)}>
  <LogIn size={16}/> Admin
 </button>
}

   </div>
  </header>  <section className="cards">
   <article><Wallet/><small>মোট জমা</small><b>{money(totals.income)}</b></article>
   <article><Receipt/><small>মোট খরচ</small><b>{money(totals.expense)}</b></article>
   <article><Wallet/><small>বর্তমান সঞ্চয়</small><b>{money(totals.balance)}</b></article>
  </section>{error&&<div className="error">{error}</div>}

{isAdmin&&<>

   <section className="panel">
    <h2><Settings size={19}/> সদস্য-পিছু লক্ষ্যমাত্রা পরিবর্তন</h2><form className="entry" onSubmit={saveTarget}>
 <label>
  বর্তমান লক্ষ্যমাত্রা (টাকা)
  <input
   type="number"
   min="1"
   required
   value={targetInput}
   onChange={e=>setTargetInput(e.target.value)}
   placeholder="যেমন ৭০০"
  />
 </label>

 <button className="primary">
  <Settings size={17}/> লক্ষ্যমাত্রা সেভ করুন
 </button>
</form>

<small>
 বর্তমান লক্ষ্যমাত্রা: {money(targetAmount)} · পরিবর্তন সবার অ্যাপে দেখানো হবে।
</small>

   </section>   <section className="panel">
    <h2><FileDown size={19}/> হিসাবের PDF রিপোর্ট</h2>
    <button className="primary" type="button" onClick={downloadPDF}>
     <FileDown size={17}/> PDF ডাউনলোড করুন
    </button>
   </section>
  </>}{isAdmin&&<section className="panel">

   <h2><Users size={19}/> নতুন সদস্য যোগ করুন</h2>   <form className="entry" onSubmit={addMember}>
    <label>
     সদস্যের নাম
     <input required value={newMember} onChange={e=>setNewMember(e.target.value)} placeholder="নতুন সদস্যের নাম"/>
    </label><button className="primary">
 <Plus size={17}/> সদস্য যোগ করুন
</button>

   </form>
  </section>}{isAdmin&&<section className="panel">

   <h2><Plus size={19}/> নতুন এন্ট্রি</h2>   <form onSubmit={addEntry} className="entry">
    <label>
     এন্ট্রির ধরন
     <select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}>
      <option value="payment">সদস্যের জমা</option>
      <option value="expense">খরচ</option>
     </select>
    </label>{form.kind==='payment'?
 <label>
  সদস্য
  <select required value={form.member_id} onChange={e=>setForm({...form,member_id:e.target.value})}>
   <option value="">সদস্য নির্বাচন করুন</option>
   {members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}
  </select>
 </label>:
 <label>
  খরচের বিবরণ
  <input required value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="যেমন: মুরগি কেনা"/>
 </label>
}

<label>
 টাকার পরিমাণ
 <input required min="1" type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="টাকা"/>
</label>

{form.kind==='payment'&&<label>
 মন্তব্য (ঐচ্ছিক)
 <input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="কিস্তি / অগ্রিম"/>
</label>}

<button className="primary">
 <Plus size={17}/> সেভ করুন
</button>

   </form>
  </section>}  <nav>
   <button className={tab==='members'?'active':''} onClick={()=>setTab('members')}>
    <Users size={17}/> সদস্যদের জমা
   </button><button className={tab==='expenses'?'active':''} onClick={()=>setTab('expenses')}>
<Receipt size={17}/> খরচের তালিকা
</button>

  </nav>{tab==='members'?

   <section className="panel">
    <div className="section-title">
     <h2>সদস্যদের হিসাব</h2> <div className="search">
  <Search size={16}/>
  <input placeholder="নাম খুঁজুন" value={search} onChange={e=>setSearch(e.target.value)}/>
 </div>
</div>

<div className="table-wrap">
 <table>
  <thead>
   <tr>
    <th>ক্রমিক</th>
    <th>নাম</th>
    <th>মোট জমা</th>
    <th>বাকি (লক্ষ্য {money(targetAmount)})</th>
    {isAdmin&&<th>ব্যবস্থা</th>}
   </tr>
  </thead>

  <tbody>
   {filtered.map(m=>{
    const paid=paidFor(m.id);

    return <tr key={m.id}>
     <td>{m.serial}</td>
     <td>{m.name}</td>
     <td className="green">{money(paid)}</td>
     <td>{money(Math.max(0,targetAmount-paid))}</td>
     {isAdmin&&<td><button className="danger" onClick={()=>deleteMember(m.id,m.name)}>সদস্য মুছুন</button></td>}
    </tr>;
   })}
  </tbody>
 </table>
</div>

   </section>:
   <section className="panel">
    <h2>খরচের তালিকা</h2><div className="table-wrap">
 <table>
  <thead>
   <tr>
    <th>বিবরণ</th>
    <th>তারিখ</th>
    <th>টাকা</th>
    {isAdmin&&<th>ব্যবস্থা</th>}
   </tr>
  </thead>

  <tbody>
   {tx.filter(x=>x.type==='expense').map(x=><tr key={x.id}>
    <td>{x.description}</td>
    <td>{new Date(x.created_at).toLocaleDateString('bn-IN')}</td>
    <td>{money(x.amount)}</td>
    {isAdmin&&<td><button className="danger" onClick={()=>deleteTransaction(x.id)}>মুছুন</button></td>}
   </tr>)}
  </tbody>
 </table>
</div>

   </section>
  }  <section className="panel">
   <div className="section-title">
    <h2>সাম্প্রতিক লেনদেন</h2>
    <button className="refresh" onClick={load}>
     <RefreshCw size={16}/> রিফ্রেশ
    </button>
   </div>{tx.slice(0,8).map(x=><div className="txn" key={x.id}>
<div>
<b>{x.type==='payment'?'জমা':'খরচ'}</b>
<small>
{x.description||members.find(m=>m.id===x.member_id)?.name||'সদস্যের জমা'}
{' · '}
{new Date(x.created_at).toLocaleString('bn-IN')}
</small>
</div>

<div className="txn-actions">
 <strong className={x.type==='payment'?'green':'red'}>
  {x.type==='payment'?'+':'−'}{money(x.amount)}
 </strong>

 {isAdmin&&<button className="danger" onClick={()=>deleteTransaction(x.id)}>মুছুন</button>}
</div>

   </div>)}
  </section>  <footer>
   তথ্য স্বয়ংক্রিয়ভাবে আপডেট হয় · {loading?'লোড হচ্ছে…':'সর্বশেষ তথ্য প্রদর্শিত'}   <div style={{marginTop:'10px'}}>
    Developer: <strong>বিশ্বনাথ মাহাত</strong>
    <br/>
    <a href="tel:+919748796965" style={{color:'inherit',textDecoration:'none'}}>
     📞 +91 9748796965
    </a>
   </div>
  </footer>{loginOpen&&<div className="modal-bg">

   <form className="modal" onSubmit={signIn}>
    <h2>Admin লগইন</h2><label>
 ইমেইল
 <input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/>
</label>

<label>
 পাসওয়ার্ড
 <input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/>
</label>

<div className="modal-actions">
 <button type="button" className="ghost" onClick={()=>setLoginOpen(false)}>বন্ধ</button>
 <button className="primary">লগইন</button>
</div>

   </form>
  </div>} </main>;
}createRoot(document.getElementById('root')).render(<App/>);
