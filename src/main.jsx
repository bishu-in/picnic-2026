
import React, {useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {RefreshCw, LogIn, LogOut, Plus, Users, Wallet, Receipt, Search, Wifi, WifiOff} from 'lucide-react';
import './style.css';

const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase=url&&key?createClient(url,key):null;
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
function App(){
 const [members,setMembers]=useState([]),[tx,setTx]=useState([]),[session,setSession]=useState(null),[isAdmin,setIsAdmin]=useState(false);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[loginOpen,setLoginOpen]=useState(false);
 const [tab,setTab]=useState('members'),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[online,setOnline]=useState(false),[error,setError]=useState('');
 const [form,setForm]=useState({kind:'payment',member_id:'',amount:'',description:''});
 const [newMember,setNewMember]=useState('');
 async function load(){if(!supabase){setLoading(false);return} setLoading(true);let [m,t]=await Promise.all([supabase.from('members').select('*').order('serial'),supabase.from('transactions').select('*').order('created_at',{ascending:false})]);if(m.error||t.error)setError(m.error?.message||t.error?.message);else{setMembers(m.data||[]);setTx(t.data||[])}setLoading(false)}
 useEffect(()=>{if(!supabase){setLoading(false);return}supabase.auth.getSession().then(({data})=>{setSession(data.session);setIsAdmin(data.session?.user?.app_metadata?.role==='admin')});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);setIsAdmin(s?.user?.app_metadata?.role==='admin')});load();const ch=supabase.channel('live-picnic').on('postgres_changes',{event:'*',schema:'public',table:'members'},load).on('postgres_changes',{event:'*',schema:'public',table:'transactions'},load).subscribe(s=>setOnline(s==='SUBSCRIBED'));return()=>{subscription.unsubscribe();supabase.removeChannel(ch)}},[]);
 const totals=useMemo(()=>{let income=tx.filter(x=>x.type==='payment').reduce((a,x)=>a+Number(x.amount),0),expense=tx.filter(x=>x.type==='expense').reduce((a,x)=>a+Number(x.amount),0);return {income,expense,balance:income-expense}},[tx]);
 const paidFor=id=>tx.filter(x=>x.type==='payment'&&x.member_id===id).reduce((a,x)=>a+Number(x.amount),0);
 const filtered=members.filter(m=>m.name.toLowerCase().includes(search.toLowerCase()));
 async function signIn(e){e.preventDefault();setError('');let {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);else{setSession(data.session);setIsAdmin(data.session.user.app_metadata?.role==='admin');setLoginOpen(false);setPassword('')}}
 async function signOut(){await supabase.auth.signOut();setSession(null);setIsAdmin(false)}
 async function addMember(e){e.preventDefault();setError('');const serial=members.reduce((n,m)=>Math.max(n,Number(m.serial)||0),0)+1;const {error}=await supabase.from('members').insert({serial,name:newMember.trim()});if(error)setError(error.message);else{setNewMember('');await load()}}
 async function deleteTransaction(id){if(!confirm('এই লেনদেনটি স্থায়ীভাবে মুছে ফেলবেন?'))return;const {error}=await supabase.from('transactions').delete().eq('id',id);if(error)setError(error.message);else await load()}
 async function deleteMember(id,name){if(!confirm(name+' সদস্যকে মুছে ফেলবেন? তার জমার রেকর্ড থাকলে সেটি আগে মুছতে হবে।'))return;const {error}=await supabase.from('members').delete().eq('id',id);if(error)setError(error.message);else await load()}
 async function addEntry(e){e.preventDefault();setError('');let payload={type:form.kind,amount:Number(form.amount),description:form.description.trim()};if(form.kind==='payment')payload.member_id=form.member_id||null;let {error}=await supabase.from('transactions').insert(payload);if(error)setError(error.message);else{setForm({...form,amount:'',description:''});await load()}}
 if(!supabase)return <main className="setup"><h1>পিকনিক ২০২৬</h1><h2>সেটআপ বাকি আছে</h2><p>প্রজেক্টের .env.example ফাইলে Supabase URL এবং anon key বসিয়ে অ্যাপ চালু করুন। বিস্তারিত README.md-এ আছে।</p></main>;
 return <main className="wrap">
  <header><div><div className="eyebrow">বার্ষিক পিকনিক</div><h1>পিকনিক ২০২৬</h1><p>জমা – খরচের লাইভ হিসাব</p></div><div className="head-actions"><span className="live">{online?<Wifi size={16}/>:<WifiOff size={16}/>} {online?'লাইভ':'সংযোগ হচ্ছে'}</span>{isAdmin?<button className="ghost" onClick={signOut}><LogOut size={16}/> লগআউট</button>:<button className="ghost" onClick={()=>setLoginOpen(true)}><LogIn size={16}/> Admin</button>}</div></header>
  <section className="cards"><article><Wallet/><small>মোট জমা</small><b>{money(totals.income)}</b></article><article><Receipt/><small>মোট খরচ</small><b>{money(totals.expense)}</b></article><article><Wallet/><small>বর্তমান সঞ্চয়</small><b>{money(totals.balance)}</b></article></section>
  {error&&<div className="error">{error}</div>}
  {isAdmin&&<section className="panel"><h2><Users size={19}/> নতুন সদস্য যোগ করুন</h2><form className="entry" onSubmit={addMember}><label>সদস্যের নাম<input required value={newMember} onChange={e=>setNewMember(e.target.value)} placeholder="নতুন সদস্যের নাম"/></label><button className="primary"><Plus size={17}/> সদস্য যোগ করুন</button></form></section>}
  {isAdmin&&<section className="panel"><h2><Plus size={19}/> নতুন এন্ট্রি</h2><form onSubmit={addEntry} className="entry">
   <label>এন্ট্রির ধরন<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}><option value="payment">সদস্যের জমা</option><option value="expense">খরচ</option></select></label>
   {form.kind==='payment'?<label>সদস্য<select required value={form.member_id} onChange={e=>setForm({...form,member_id:e.target.value})}><option value="">সদস্য নির্বাচন করুন</option>{members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></label>:<label>খরচের বিবরণ<input required value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="যেমন: মুরগি কেনা"/></label>}
   <label>টাকার পরিমাণ<input required min="1" type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="টাকা"/></label>
   {form.kind==='payment'&&<label>মন্তব্য (ঐচ্ছিক)<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="কিস্তি / অগ্রিম"/></label>}
   <button className="primary"><Plus size={17}/> সেভ করুন</button>
  </form></section>}
  <nav><button className={tab==='members'?'active':''} onClick={()=>setTab('members')}><Users size={17}/> সদস্যদের জমা</button><button className={tab==='expenses'?'active':''} onClick={()=>setTab('expenses')}><Receipt size={17}/> খরচের তালিকা</button></nav>
  {tab==='members'?<section className="panel"><div className="section-title"><h2>সদস্যদের হিসাব</h2><div className="search"><Search size={16}/><input placeholder="নাম খুঁজুন" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="table-wrap"><table><thead><tr><th>ক্রমিক</th><th>নাম</th><th>মোট জমা</th><th>বাকি (লক্ষ্য ₹৭০০)</th>{isAdmin&&<th>ব্যবস্থা</th>}</tr></thead><tbody>{filtered.map(m=>{let paid=paidFor(m.id);return <tr key={m.id}><td>{m.serial}</td><td>{m.name}</td><td className="green">{money(paid)}</td><td>{money(Math.max(0,700-paid))}</td>{isAdmin&&<td><button className="danger" onClick={()=>deleteMember(m.id,m.name)}>সদস্য মুছুন</button></td>}</tr>})}</tbody></table></div></section>:<section className="panel"><h2>খরচের তালিকা</h2><div className="table-wrap"><table><thead><tr><th>বিবরণ</th><th>তারিখ</th><th>টাকা</th>{isAdmin&&<th>ব্যবস্থা</th>}</tr></thead><tbody>{tx.filter(x=>x.type==='expense').map(x=><tr key={x.id}><td>{x.description}</td><td>{new Date(x.created_at).toLocaleDateString('bn-IN')}</td><td>{money(x.amount)}</td>{isAdmin&&<td><button className="danger" onClick={()=>deleteTransaction(x.id)}>মুছুন</button></td>}</tr>)}</tbody></table></div></section>}
  <section className="panel"><div className="section-title"><h2>সাম্প্রতিক লেনদেন</h2><button className="refresh" onClick={load}><RefreshCw size={16}/> রিফ্রেশ</button></div>{tx.slice(0,8).map(x=><div className="txn" key={x.id}><div><b>{x.type==='payment'?'জমা':'খরচ'}</b><small>{x.description||members.find(m=>m.id===x.member_id)?.name||'সদস্যের জমা'} · {new Date(x.created_at).toLocaleString('bn-IN')}</small></div><div className="txn-actions"><strong className={x.type==='payment'?'green':'red'}>{x.type==='payment'?'+':'−'}{money(x.amount)}</strong>{isAdmin&&<button className="danger" onClick={()=>deleteTransaction(x.id)}>মুছুন</button>}</div></div>)}</section>
  <footer>তথ্য স্বয়ংক্রিয়ভাবে আপডেট হয় · {loading?'লোড হচ্ছে…':'সর্বশেষ তথ্য প্রদর্শিত'}</footer>
  {loginOpen&&<div className="modal-bg"><form className="modal" onSubmit={signIn}><h2>Admin লগইন</h2><label>ইমেইল<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>পাসওয়ার্ড<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><div className="modal-actions"><button type="button" className="ghost" onClick={()=>setLoginOpen(false)}>বন্ধ</button><button className="primary">লগইন</button></div></form></div>}
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
