import { FormEvent, useEffect, useState } from "react";

type User = { id:string; name:string; email:string; role:"owner"|"worker"; permissions:string[] };
type Item = { id:string; name:string; category:string; unit:string; stockQty:number; costPrice:number; sellingPrice:number; packSize:number; packLabel:string; packSellingPrice:number };
type Tx = { id:string; date:string; type:string; itemName?:string; quantity?:number; amount:number; paymentMethod:string; notes?:string };

const payments = ["Cash","M-Pesa","Equity","KCB","Co-op","Eco Bank","Other"];
const cats = ["Animal Feeds","Seedlings","Fertilizer","Pesticides","Veterinary","Tools","Other"];
const money = (n:number) => `KES ${Number(n||0).toLocaleString("en-KE",{minimumFractionDigits:2})}`;
const today = () => new Date().toISOString().slice(0,10);

function greeting(name: string) {
  const hour = new Date().getHours();

  let message = "Good evening";

  if (hour >= 5 && hour < 12) {
    message = "Good morning";
  } else if (hour >= 12 && hour < 17) {
    message = "Good afternoon";
  } else if (hour >= 17 && hour < 22) {
    message = "Good evening";
  } else {
    message = "Good night";
  }

  return `${message}, ${name.split(" ")[0]}`;
}

async function api<T=any>(path:string, options:RequestInit={}) {
  const res = await fetch(path,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})},credentials:"include"});
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export default function App(){
  const [user,setUser]=useState<User|null|undefined>(undefined);
  const [tab,setTab]=useState("dashboard"),[date,setDate]=useState(today());
  const [items,setItems]=useState<Item[]>([]),[tx,setTx]=useState<Tx[]>([]),[summary,setSummary]=useState<any>({}),[error,setError]=useState("");

  const [theme,setTheme]=useState<"light"|"dark">(() => {
    const saved = localStorage.getItem("kirathimo-theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("kirathimo-theme", theme);
  }, [theme]);

  async function refresh(){
    try{
      const me=await api<{user:User}>("/api/auth/me"); setUser(me.user);
      const [i,t,s]=await Promise.all([
        api<{items:Item[]}>("/api/items"),
        api<{items:Tx[]}>("/api/transactions?date="+date),
        api("/api/summary?date="+date)
      ]);
      setItems(i.items);setTx(t.items);setSummary(s);setError("");
    }catch(e:any){
      if(e.message==="Not authenticated") setUser(null); else setError(e.message);
    }
  }
  useEffect(()=>{refresh()},[]);
  useEffect(()=>{if(user) refresh()},[date]);
  useEffect(()=>{
    if(!user)return;
    const id=window.setInterval(refresh,5000);
    return()=>window.clearInterval(id);
  },[user,date]);

  const params=new URLSearchParams(window.location.search);
  const inviteToken=params.get("inviteToken");
  const resetToken=params.get("resetToken");

  if(inviteToken&&!user)
    return <InviteSetup
      token={inviteToken}
      onDone={()=>{
        window.history.replaceState(
          {},
          document.title,
          "/"
        );
        refresh();
      }}
    />;

  if(resetToken&&!user)
    return <ResetPassword
      token={resetToken}
      onDone={()=>{
        window.history.replaceState(
          {},
          document.title,
          "/"
        );
        refresh();
      }}
    />;

  if(user===undefined)
    return <div className="center">
      Loading KIRATHIMO…
    </div>;

  if(!user)
    return <Auth onDone={refresh}/>;

  const allNav=[["dashboard","Dashboard"],["sales","Sales"],["purchases","Purchases"],["inventory","Inventory"],["reports","Reports"],["banking","Agency Banking"],["team","Team"],["requests","Requests"]] as string[][];
  const nav=allNav.filter(([key]) =>
    key==="team" ? user.role==="owner" :
    key==="requests" ? true :
    user.role==="owner" || user.permissions?.includes(key)
  );
  return <div className="app">
    <aside>
      <div className="brand"><div className="logo">KA</div><div><b>KIRATHIMO</b><small>AGRO SERVICES</small></div></div>
      {nav.map(([key,label])=><button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}>{label}</button>)}
      <div className="account"><b>{user.name}</b><small>{user.role}</small><button onClick={async()=>{await api("/api/auth/logout",{method:"POST"});setUser(null)}}>Sign out</button></div>
    </aside>
    <main>
      <header>
        <div>
          <h1>{tab[0].toUpperCase()+tab.slice(1)}</h1>
          <p>{tab === "dashboard" ? greeting(user.name) : "Shared business data • refreshes every 5 seconds"}</p>
        </div>

        <div className="header-actions">
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          >
            {theme === "light" ? "🌙 Dark" : "☀️ Light"}
          </button>

          <input
            type="date"
            value={date}
            onChange={e=>setDate(e.target.value)}
          />
        </div>
      </header>
      {tab === "dashboard" && (
        <section className="welcome-banner">
          <div>
            <div className="eyebrow">Kirathimo Agro Services</div>
            <h2>{greeting(user.name)} 👋</h2>
            <p>
              Manage your sales, stock, purchases and agency banking
              from one powerful business platform.
            </p>
          </div>

          <div className="welcome-icon">🌱</div>
        </section>
      )}

      {error&&<div className="notice">{error}</div>}
      {tab==="dashboard"&&<Dashboard s={summary} tx={tx}/>}
      {tab==="sales"&&<Entry type="sale" items={items} onSaved={refresh}/>}
      {tab==="purchases"&&<Entry type="purchase" items={items} onSaved={refresh}/>}
      {tab==="inventory"&&<Inventory items={items} owner={user.role==="owner"} onSaved={refresh}/>}
      {tab==="reports"&&<Report s={summary} tx={tx} date={date}/>}
      {tab==="banking"&&(user.role==="owner"||user.permissions?.includes("banking"))&&<Banking date={date} owner={user.role==="owner"}/>}
      {tab==="team"&&user.role==="owner"&&<Team user={user}/> }
      {tab==="requests"&&<Requests user={user}/>}
    </main>
  </div>;
}

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete
}:{
  label:string;
  value:string;
  onChange:(value:string)=>void;
  placeholder?:string;
  autoComplete?:string;
}){
  const [show,setShow]=useState(false);

  return (
    <label className="password-field">
      <span>{label}</span>

      <div className="password-input-wrap">
        <input
          type={show ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={e=>onChange(e.target.value)}
        />

        <button
          type="button"
          className="password-toggle"
          onClick={()=>setShow(v=>!v)}
          aria-label={show ? `Hide ${label}` : `Show ${label}`}
          title={show ? `Hide ${label}` : `Show ${label}`}
        >
          {show ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.3A10.8 10.8 0 0 1 12 4c5.1 0 8.8 3.9 10 8-.4 1.4-1.1 2.6-2 3.7M6.2 6.2C4.7 7.5 3.6 9.1 3 12c1.2 4.1 4.9 8 9 8 1.6 0 3-.4 4.3-1.1"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"
              />
              <circle cx="12" cy="12" r="2.8" />
            </svg>
          )}
        </button>
      </div>
    </label>
  );
}

function Auth({onDone}:{onDone:()=>void}){
  const [mode,setMode]=useState<"login"|"register"|"request">("login");
  const [f,setF]=useState({name:"",email:"",password:""});
  const [msg,setMsg]=useState("");
  const [forgot,setForgot]=useState(false);
  const [forgotEmail,setForgotEmail]=useState("");
  const [forgotMsg,setForgotMsg]=useState("");
  const [requestRole,setRequestRole]=useState<"worker"|"owner">("worker");
  const [requestMsg,setRequestMsg]=useState("");

  async function submit(e:FormEvent){
    e.preventDefault();
    setMsg("");

    try{
      await api(
        mode==="login"
          ? "/api/auth/login"
          : "/api/auth/register",
        {
          method:"POST",
          body:JSON.stringify(f)
        }
      );

      onDone();
    }catch(e:any){
      setMsg(e.message)
    }
  }

  async function requestAccess(e:FormEvent){
    e.preventDefault();
    setRequestMsg("");

    try{
      const r =
        await api<{message:string}>(
          "/api/access-requests",
          {
            method:"POST",
            body:JSON.stringify({
              name:f.name,
              email:f.email,
              role:requestRole
            })
          }
        );

      setRequestMsg(r.message);

      setF({
        name:"",
        email:"",
        password:""
      });
    }catch(e:any){
      setRequestMsg(e.message);
    }
  }

  async function requestReset(e:FormEvent){
    e.preventDefault();
    setForgotMsg("");

    try{
      const r =
        await api<{message:string}>(
          "/api/auth/forgot-password",
          {
            method:"POST",
            body:JSON.stringify({
              email:forgotEmail
            })
          }
        );

      setForgotMsg(r.message);
    }catch(e:any){
      setForgotMsg(e.message)
    }
  }

  if(forgot){
    return <div className="login">
      <section className="card login-card">
        <div className="logo">KA</div>

        <h1>Reset your password</h1>

        <p>
          Enter the same email address
          used for your Kirathimo account.
        </p>

        <form onSubmit={requestReset}>
          <label>
            Email
            <input
              type="email"
              required
              value={forgotEmail}
              onChange={
                e=>setForgotEmail(e.target.value)
              }
            />
          </label>

          <button className="primary">
            Send reset link
          </button>
        </form>

        {forgotMsg&&
          <div
            className={
              forgotMsg.includes("sent")
                ? "success"
                : "error"
            }
          >
            {forgotMsg}
          </div>
        }

        <button
          type="button"
          onClick={()=>{
            setForgot(false);
            setForgotMsg("");
          }}
        >
          Back to sign in
        </button>
      </section>
    </div>;
  }

  return <div className="login">
    <section className="card login-card">

      <div className="logo">KA</div>

      <h1>
        KIRATHIMO AGRO SERVICES
      </h1>

      <p>
        Sales, stock, payments and daily
        profit/loss.
      </p>

      <div className="tabs">

        <button
          className={
            mode==="login"
              ? "selected"
              : ""
          }
          onClick={()=>
            setMode("login")
          }
        >
          Sign in
        </button>

        <button
          className={
            mode==="register"
              ? "selected"
              : ""
          }
          onClick={()=>{
            setMode("register");
            setMsg("");
            setRequestMsg("");
          }}
        >
          First setup
        </button>

        <button
          className={
            mode==="request"
              ? "selected"
              : ""
          }
          onClick={()=>{
            setMode("request");
            setMsg("");
            setRequestMsg("");
          }}
        >
          Request access
        </button>

      </div>

      {mode==="request" ? (
        <form onSubmit={requestAccess}>

          <label>
            Full name
            <input
              required
              value={f.name}
              onChange={
                e=>setF({
                  ...f,
                  name:e.target.value
                })
              }
            />
          </label>

          <label>
            Email
            <input
              type="email"
              required
              value={f.email}
              onChange={
                e=>setF({
                  ...f,
                  email:e.target.value
                })
              }
            />
          </label>

          <div className="role-picker-field">
            <span className="role-picker-label">
              Requested role
            </span>

            <div className="role-picker">
              <button
                type="button"
                className={
                  requestRole==="worker"
                    ? "role-option selected"
                    : "role-option"
                }
                onClick={()=>setRequestRole("worker")}
              >
                <span className="role-option-title">
                  Employee
                </span>
                <span className="role-option-description">
                  Access as a business employee
                </span>
              </button>

              <button
                type="button"
                className={
                  requestRole==="owner"
                    ? "role-option selected"
                    : "role-option"
                }
                onClick={()=>setRequestRole("owner")}
              >
                <span className="role-option-title">
                  Owner
                </span>
                <span className="role-option-description">
                  Full business owner access
                </span>
              </button>
            </div>
          </div>

          <button className="primary">
            Submit access request
          </button>

        </form>
      ) : (
        <form onSubmit={submit}>

          {mode==="register"&&
            <label>
              Owner name
              <input
                required
                value={f.name}
                onChange={
                  e=>setF({
                    ...f,
                    name:e.target.value
                  })
                }
              />
            </label>
          }

          <label>
            Email
            <input
              type="email"
              required
              value={f.email}
              onChange={
                e=>setF({
                  ...f,
                  email:e.target.value
                })
              }
            />
          </label>

          <PasswordField
            label="Password"
            value={f.password}
            autoComplete="current-password"
            onChange={value=>setF({
              ...f,
              password:value
            })}
          />

          <button className="primary">
            {
              mode==="login"
                ? "Sign in"
                : "Create owner account"
            }
          </button>

        </form>
      )}

      {mode==="login"&&
        <button
          type="button"
          className="link-button"
          onClick={()=>
            setForgot(true)
          }
        >
          Forgot password?
        </button>
      }

      {mode==="request"&&
        <p className="hint">
          Your request will be reviewed by
          the business owner. If approved,
          you will receive an invitation by
          email.
        </p>
      }

      {mode!=="request"&&
        <p className="hint">
          First setup works only when
          there are no users.
        </p>
      }

      {msg&&mode!=="request"&&
        <div className="error">
          {msg}
        </div>
      }

      {requestMsg&&mode==="request"&&
        <div
          className={
            requestMsg.includes("submitted")
              ? "success"
              : "error"
          }
        >
          {requestMsg}
        </div>
      }

    </section>
  </div>;
}

function InviteSetup({
  token,
  onDone
}:{
  token:string;
  onDone:()=>void
}){
  const [f,setF]=useState({
    name:"",
    email:"",
    password:"",
    confirm:""
  });

  const [msg,setMsg]=useState("");

  async function submit(e:FormEvent){
    e.preventDefault();
    setMsg("");

    if(f.password!==f.confirm){
      setMsg(
        "Passwords do not match."
      );
      return;
    }

    try{
      await api(
        "/api/auth/register",
        {
          method:"POST",
          body:JSON.stringify({
            name:f.name,
            email:f.email,
            password:f.password,
            inviteToken:token
          })
        }
      );

      onDone();
    }catch(e:any){
      setMsg(e.message)
    }
  }

  return <div className="login">
    <section className="card login-card">

      <div className="logo">
        KA
      </div>

      <h1>
        Accept your invitation
      </h1>

      <p>
        Create your Kirathimo Agro Services
        password to activate your account.
      </p>

      <form onSubmit={submit}>

        <label>
          Name
          <input
            required
            value={f.name}
            onChange={
              e=>setF({
                ...f,
                name:e.target.value
              })
            }
          />
        </label>

        <label>
          Invited email
          <input
            type="email"
            required
            value={f.email}
            onChange={
              e=>setF({
                ...f,
                email:e.target.value
              })
            }
          />
        </label>

        <PasswordField
          label="Password"
          value={f.password}
          autoComplete="new-password"
          onChange={value=>setF({
            ...f,
            password:value
          })}
        />

        <PasswordField
          label="Confirm password"
          value={f.confirm}
          autoComplete="new-password"
          onChange={value=>setF({
            ...f,
            confirm:value
          })}
        />

        <button className="primary">
          Create password & activate account
        </button>

      </form>

      {msg&&
        <div className="error">
          {msg}
        </div>
      }

      <p className="hint">
        Use the same email address that
        received this invitation.
      </p>

    </section>
  </div>;
}

function ResetPassword({
  token,
  onDone
}:{
  token:string;
  onDone:()=>void
}){
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [msg,setMsg]=useState("");

  async function submit(e:FormEvent){
    e.preventDefault();
    setMsg("");

    if(password!==confirm){
      setMsg(
        "Passwords do not match."
      );
      return;
    }

    try{
      await api(
        "/api/auth/reset-password",
        {
          method:"POST",
          body:JSON.stringify({
            token,
            password
          })
        }
      );

      onDone();
    }catch(e:any){
      setMsg(e.message)
    }
  }

  return <div className="login">
    <section className="card login-card">

      <div className="logo">
        KA
      </div>

      <h1>
        Create a new password
      </h1>

      <p>
        Choose a new password for your
        Kirathimo Agro Services account.
      </p>

      <form onSubmit={submit}>

        <PasswordField
          label="New password"
          value={password}
          autoComplete="new-password"
          onChange={setPassword}
        />

        <PasswordField
          label="Confirm password"
          value={confirm}
          autoComplete="new-password"
          onChange={setConfirm}
        />

        <button className="primary">
          Save new password
        </button>

      </form>

      {msg&&
        <div className="error">
          {msg}
        </div>
      }

    </section>
  </div>;
}

function Dashboard({s,tx}:{s:any;tx:Tx[]}){return <><div className="metrics"><M l="Sales" v={money(s.sales)}/><M l="COGS" v={money(s.cogs)}/><M l="Expenses" v={money(s.expenses)}/><M l={s.netProfit>=0?"Profit":"Loss"} v={money(Math.abs(s.netProfit))}/><M l="Cash movement" v={money(s.cashMovement)}/></div><div className="grid"><section className="card"><h2>Payment channels</h2>{payments.map(p=><div className="pay" key={p}><span>{p}</span><b>{money(s.byPayment?.[p]||0)}</b></div>)}</section><section className="card"><h2>Transactions</h2><Table tx={tx.slice(0,12)}/></section></div></>}
function M({l,v}:{l:string;v:string}){return <div className="metric"><span>{l}</span><strong>{v}</strong></div>}

function Entry({type,items,onSaved}:{type:"sale"|"purchase";items:Item[];onSaved:()=>void}){
  const [f,setF]=useState({itemId:"",quantity:"1",unitPrice:"",paymentMethod:"M-Pesa",date:today(),notes:"",saleUnit:"base"});
  const [msg,setMsg]=useState("");
  const item=items.find(i=>i.id===f.itemId);
  const packSize=Math.max(Number(item?.packSize||1),0.001);
  const packPrice=Number(item?.packSellingPrice||0)>0?Number(item?.packSellingPrice):Number(item?.sellingPrice||0)*packSize;
  const isPack=type==="sale"&&f.saleUnit==="pack";
  const entered=Number(f.quantity||0);
  const baseQuantity=isPack?entered*packSize:entered;
  const basePrice=isPack?Number(f.unitPrice||0)/packSize:Number(f.unitPrice||0);
  const total=entered*Number(f.unitPrice||0);

  function choose(id:string){
    const i=items.find(x=>x.id===id);
    setF({...f,itemId:id,unitPrice:String(type==="sale"?i?.sellingPrice||0:i?.costPrice||0),saleUnit:"base"});
    setMsg("");
  }

  function changeSaleUnit(unit:"base"|"pack"){
    if(!item)return;
    setF({...f,saleUnit:unit,unitPrice:String(unit==="pack"?packPrice:item.sellingPrice)});
  }

  async function submit(e:FormEvent){
    e.preventDefault();
    setMsg("");
    if(!item){setMsg("Select an item.");return}
    if(!Number.isFinite(entered)||entered<=0||!Number.isFinite(basePrice)||basePrice<=0){setMsg("Enter a valid quantity and price.");return}
    if(type==="sale"&&baseQuantity>item.stockQty+0.000001){setMsg(`Not enough stock. Available: ${item.stockQty} ${item.unit}.`);return}
    try{
      await api("/api/transactions",{method:"POST",body:JSON.stringify({...f,type,quantity:baseQuantity,unitPrice:basePrice})});
      setMsg("Saved successfully.");
      setF({...f,itemId:"",quantity:"1",unitPrice:"",saleUnit:"base"});
      onSaved();
    }catch(e:any){setMsg(e.message)}
  }

  return <section className="card form"><h2>Record {type}</h2><form onSubmit={submit}>
    <label>Item<select required value={f.itemId} onChange={e=>choose(e.target.value)}>
      <option value="">Select item</option>
      {items.map(i=><option key={i.id} value={i.id} disabled={type==="sale"&&i.stockQty<=0}>
        {i.name} • {i.stockQty<=0?"OUT OF STOCK":`${i.stockQty} ${i.unit} available`}
      </option>)}
    </select></label>

    {item&&type==="sale"&&<label>Sell as
      <select value={f.saleUnit} onChange={e=>changeSaleUnit(e.target.value as "base"|"pack")}>
        <option value="base">By {item.unit}</option>
        <option value="pack">{item.packLabel} ({item.packSize} {item.unit})</option>
      </select>
    </label>}

    <div className="two">
      <label>Quantity<input type="number" min="0.001" step="0.001"
        max={type==="sale"&&item?(isPack?item.stockQty/packSize:item.stockQty):undefined}
        required value={f.quantity} onChange={e=>setF({...f,quantity:e.target.value})}/></label>
      <label>{isPack?`${item?.packLabel||"Package"} price (KES)`:`Price per ${item?.unit||"unit"} (KES)`}
        <input type="number" min="0.01" step="0.01" required value={f.unitPrice}
          onChange={e=>setF({...f,unitPrice:e.target.value})}/>
      </label>
    </div>

    {item&&<p className="hint">
      {type==="sale"
        ?`Available: ${item.stockQty} ${item.unit}. This sale deducts ${baseQuantity.toLocaleString()} ${item.unit}.`
        :`This purchase adds ${baseQuantity.toLocaleString()} ${item.unit} to stock.`}
    </p>}

    <div className="two">
      <label>Payment<select value={f.paymentMethod} onChange={e=>setF({...f,paymentMethod:e.target.value})}>
        {payments.map(p=><option key={p}>{p}</option>)}
      </select></label>
      <label>Date<input type="date" required value={f.date} onChange={e=>setF({...f,date:e.target.value})}/></label>
    </div>
    <label>Notes<input value={f.notes} onChange={e=>setF({...f,notes:e.target.value})}/></label>
    <div className="total">Total <b>{money(total)}</b></div>
    <button className="primary">Save {type}</button>
    {msg&&<div className={msg.startsWith("Saved")?"success":"error"}>{msg}</div>}
    {item&&type==="sale"&&<p className="hint">Estimated gross profit: {money((basePrice-item.costPrice)*baseQuantity)}</p>}
  </form></section>
}


function Banking({date,owner}:{date:string;owner:boolean}){
  const [providers,setProviders]=useState<any[]>([]);
  const [transactions,setTransactions]=useState<any[]>([]);
  const [floatData,setFloatData]=useState<any>({providers:[],entries:[]});
  const [summary,setSummary]=useState<any>({});
  const [closings,setClosings]=useState<any[]>([]);
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState(false);

  const [txForm,setTxForm]=useState({
    providerId:"",transactionId:"",type:"deposit",customerName:"",
    customerPhone:"",amount:"",commission:"0",status:"completed",notes:""
  });
  const [floatForm,setFloatForm]=useState({
    providerId:"",entryType:"adjustment",direction:"in",
    amount:"",reference:"",notes:""
  });
  const [closingForm,setClosingForm]=useState({actualFloat:"",notes:""});

  async function load(){
    try{
      const [p,t,f,s]=await Promise.all([
        api<{providers:any[]}>("/api/banking/providers"),
        api<{transactions:any[]}>("/api/banking/transactions?date="+date),
        api<any>("/api/banking/float"),
        api<any>("/api/banking/summary?date="+date)
      ]);
      setProviders(p.providers);
      setTransactions(t.transactions);
      setFloatData(f);
      setSummary(s.summary||{});
      setClosings(s.closings||[]);
      if(!txForm.providerId&&p.providers.length)
        setTxForm(v=>({...v,providerId:p.providers.find(x=>x.isActive)?.id||""}));
      if(!floatForm.providerId&&p.providers.length)
        setFloatForm(v=>({...v,providerId:p.providers.find(x=>x.isActive)?.id||""}));
      setMsg("");
    }catch(e:any){setMsg(e.message)}
  }

  useEffect(()=>{load()},[date]);

  const balances=floatData.providers||[];
  const expectedFloat=balances.reduce((total:number,p:any)=>total+Number(p.balance||0),0);
  const activeProviders=providers.filter(p=>p.isActive);

  async function saveTransaction(e:FormEvent){
    e.preventDefault();setBusy(true);setMsg("");
    try{
      await api("/api/banking/transactions",{
        method:"POST",body:JSON.stringify({
          ...txForm,amount:Number(txForm.amount),commission:Number(txForm.commission)
        })
      });
      setMsg("Transaction recorded successfully.");
      setTxForm(v=>({...v,transactionId:"",customerName:"",customerPhone:"",amount:"",commission:"0",notes:""}));
      await load();
    }catch(e:any){setMsg(e.message)}
    finally{setBusy(false)}
  }

  async function saveProvider(provider:any){
    setBusy(true);setMsg("");
    try{
      await api("/api/banking/providers/"+provider.id,{
        method:"PATCH",
        body:JSON.stringify({agentNumber:provider.agentNumber||"",isActive:provider.isActive})
      });
      setMsg(provider.name+" settings saved.");
      await load();
    }catch(e:any){setMsg(e.message)}
    finally{setBusy(false)}
  }

  async function saveFloat(e:FormEvent){
    e.preventDefault();setBusy(true);setMsg("");
    try{
      await api("/api/banking/float",{
        method:"POST",
        body:JSON.stringify({...floatForm,amount:Number(floatForm.amount)})
      });
      setMsg("Float movement recorded.");
      setFloatForm(v=>({...v,amount:"",reference:"",notes:""}));
      await load();
    }catch(e:any){setMsg(e.message)}
    finally{setBusy(false)}
  }

  async function closeDay(e:FormEvent){
    e.preventDefault();setBusy(true);setMsg("");
    try{
      await api("/api/banking/close",{
        method:"POST",
        body:JSON.stringify({
          date,actualFloat:Number(closingForm.actualFloat),notes:closingForm.notes
        })
      });
      setMsg("Daily reconciliation saved.");
      await load();
    }catch(e:any){setMsg(e.message)}
    finally{setBusy(false)}
  }

  return <div className="banking">
    <div className="metrics">
      <M l="Deposits" v={money(summary.deposits||0)}/>
      <M l="Withdrawals" v={money(summary.withdrawals||0)}/>
      <M l="Commission earned" v={money(summary.commission||0)}/>
      <M l="Pending transactions" v={String(summary.pendingCount||0)}/>
    </div>

    {msg&&<div className={msg.includes("success")||msg.includes("saved")||msg.includes("recorded")?"success":"error"}>{msg}</div>}

    <section className="card">
      <h2>Banking providers</h2>
      <p className="hint">Configure agent numbers when available. Leave a number blank if it has not been assigned.</p>
      <div className="provider-list">
        {providers.map(provider=><div className="provider-row" key={provider.id}>
          <div className="provider-name"><b>{provider.name}</b><small>{provider.code}</small></div>
          <label>Agent number
            <input value={provider.agentNumber||""} placeholder="Not configured"
              onChange={e=>setProviders(list=>list.map(x=>x.id===provider.id?{...x,agentNumber:e.target.value}:x))}/>
          </label>
          <label className="provider-active">
            <input type="checkbox" checked={!!provider.isActive}
              onChange={e=>setProviders(list=>list.map(x=>x.id===provider.id?{...x,isActive:e.target.checked}:x))}/>
            Active
          </label>
          {owner&&<button disabled={busy} onClick={()=>saveProvider(provider)}>Save</button>}
        </div>)}
      </div>
    </section>

    <div className="grid">
      <section className="card form">
        <h2>Record banking transaction</h2>
        <p className="hint">Enter the transaction details from the provider receipt or confirmation.</p>
        <form onSubmit={saveTransaction}>
          <label>Provider<select required value={txForm.providerId} onChange={e=>setTxForm({...txForm,providerId:e.target.value})}>
            <option value="">Select provider</option>
            {activeProviders.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          <label>Provider transaction ID<input required maxLength={120} value={txForm.transactionId} onChange={e=>setTxForm({...txForm,transactionId:e.target.value})}/></label>
          <div className="two">
            <label>Transaction type<select value={txForm.type} onChange={e=>setTxForm({...txForm,type:e.target.value})}>
              <option value="deposit">Deposit</option><option value="withdrawal">Withdrawal</option>
            </select></label>
            <label>Status<select value={txForm.status} onChange={e=>setTxForm({...txForm,status:e.target.value})}>
              <option value="completed">Completed</option><option value="pending">Pending</option>
              <option value="failed">Failed</option><option value="reversed">Reversed</option>
            </select></label>
          </div>
          <div className="two">
            <label>Amount (KES)<input required type="number" min="0.01" step="0.01" value={txForm.amount} onChange={e=>setTxForm({...txForm,amount:e.target.value})}/></label>
            <label>Commission (KES)<input required type="number" min="0" step="0.01" value={txForm.commission} onChange={e=>setTxForm({...txForm,commission:e.target.value})}/></label>
          </div>
          <label>Customer name<input value={txForm.customerName} onChange={e=>setTxForm({...txForm,customerName:e.target.value})}/></label>
          <label>Customer phone<input value={txForm.customerPhone} onChange={e=>setTxForm({...txForm,customerPhone:e.target.value})}/></label>
          <label>Notes<input value={txForm.notes} onChange={e=>setTxForm({...txForm,notes:e.target.value})}/></label>
          <button className="primary" disabled={busy||!activeProviders.length}>Record transaction</button>
        </form>
      </section>

      <section className="card form">
        <h2>Float movement</h2>
        <p className="hint">Record cash or electronic float added to or removed from a provider account. This is separate from customer transaction amounts.</p>
        <form onSubmit={saveFloat}>
          <label>Provider<select required value={floatForm.providerId} onChange={e=>setFloatForm({...floatForm,providerId:e.target.value})}>
            <option value="">Select provider</option>
            {providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          <div className="two">
            <label>Movement<select value={floatForm.entryType} onChange={e=>setFloatForm({...floatForm,entryType:e.target.value})}>
              <option value="opening">Opening float</option><option value="deposit">Float added</option>
              <option value="withdrawal">Float removed</option><option value="adjustment">Adjustment</option>
            </select></label>
            <label>Direction<select value={floatForm.direction} onChange={e=>setFloatForm({...floatForm,direction:e.target.value})}>
              <option value="in">Money in (+)</option><option value="out" disabled={floatForm.entryType==="opening"}>Money out (−)</option>
            </select></label>
          </div>
          <label>Amount (KES)<input required type="number" min="0.01" step="0.01" value={floatForm.amount} onChange={e=>setFloatForm({...floatForm,amount:e.target.value})}/></label>
          <label>Reference<input value={floatForm.reference} onChange={e=>setFloatForm({...floatForm,reference:e.target.value})}/></label>
          <label>Notes<input value={floatForm.notes} onChange={e=>setFloatForm({...floatForm,notes:e.target.value})}/></label>
          <button className="primary" disabled={busy||!floatForm.providerId}>Save float movement</button>
        </form>
      </section>
    </div>

    <section className="card">
      <h2>Current float balances</h2>
      <div className="table-wrap"><table><thead><tr><th>Provider</th><th>Balance</th></tr></thead>
        <tbody>{balances.map((p:any)=><tr key={p.providerId}><td>{p.providerName}</td><td>{money(p.balance)}</td></tr>)}
          {!balances.length&&<tr><td colSpan={2}>No float records yet.</td></tr>}
        </tbody></table></div>
      <h3>Recent float movements</h3>
      <div className="table-wrap"><table><thead><tr><th>Date</th><th>Provider</th><th>Movement</th><th>Direction</th><th>Amount</th><th>Reference</th></tr></thead>
        <tbody>{(floatData.entries||[]).map((f:any)=><tr key={f.id}>
          <td>{new Date(f.createdAt).toLocaleString("en-KE")}</td><td>{f.providerName}</td>
          <td>{f.entryType}</td><td>{f.direction==="in"?"Money in":"Money out"}</td>
          <td>{money(f.amount)}</td><td>{f.reference||"—"}</td>
        </tr>)}
        {!floatData.entries?.length&&<tr><td colSpan={6}>No float movements recorded.</td></tr>}</tbody>
      </table></div>
    </section>

    <section className="card">
      <h2>Banking transactions — {date}</h2>
      <div className="table-wrap"><table><thead><tr><th>Time</th><th>Provider</th><th>Transaction ID</th><th>Type</th><th>Customer</th><th>Amount</th><th>Commission</th><th>Status</th></tr></thead>
        <tbody>{transactions.map(t=><tr key={t.id}>
          <td>{new Date(t.createdAt).toLocaleTimeString("en-KE",{hour:"2-digit",minute:"2-digit"})}</td>
          <td>{t.providerName}</td><td>{t.transactionId}</td><td>{t.type}</td>
          <td>{t.customerName||t.customerPhone||"—"}</td><td>{money(t.amount)}</td>
          <td>{money(t.commission)}</td><td><span className={"badge "+(t.status==="completed"?"in":t.status==="pending"?"pending":"out")}>{t.status}</span></td>
        </tr>)}
        {!transactions.length&&<tr><td colSpan={8}>No banking transactions for this date.</td></tr>}</tbody>
      </table></div>
    </section>

    <section className="card">
      <h2>Daily reconciliation — {date}</h2>
      <div className="metrics">
        <M l="Expected float" v={money(expectedFloat)}/>
        <M l="Deposits" v={money(summary.deposits||0)}/>
        <M l="Withdrawals" v={money(summary.withdrawals||0)}/>
        <M l="Commission" v={money(summary.commission||0)}/>
      </div>
      {owner&&<form className="closing-form" onSubmit={closeDay}>
        <label>Actual float counted (KES)<input type="number" min="0" step="0.01" required value={closingForm.actualFloat} onChange={e=>setClosingForm({...closingForm,actualFloat:e.target.value})}/></label>
        <label>Closing notes<input value={closingForm.notes} onChange={e=>setClosingForm({...closingForm,notes:e.target.value})}/></label>
        <button className="primary" disabled={busy}>Save daily closing</button>
      </form>}
      <h3>Saved closings</h3>
      <div className="table-wrap"><table><thead><tr><th>Date</th><th>Expected float</th><th>Actual float</th><th>Difference</th></tr></thead>
        <tbody>{closings.map((c:any)=><tr key={c.date}><td>{String(c.date).slice(0,10)}</td>
          <td>{money(c.expectedFloat)}</td><td>{money(c.actualFloat)}</td>
          <td>{money(c.difference)}</td></tr>)}
          {!closings.length&&<tr><td colSpan={4}>No daily closings recorded.</td></tr>}
        </tbody></table></div>
    </section>
  </div>;
}

function Inventory({items,owner,onSaved}:{items:Item[];owner:boolean;onSaved:()=>void}){
  const blank={name:"",category:"Animal Feeds",unit:"kg",stockQty:"0",costPrice:"0",sellingPrice:"0",packLabel:"bag",packSize:"50",packSellingPrice:""};
  const [f,setF]=useState(blank),[editing,setEditing]=useState<string|null>(null),[filter,setFilter]=useState("all"),[msg,setMsg]=useState("");

  async function submit(e:FormEvent){
    e.preventDefault();setMsg("");
    const stockQty=Number(f.stockQty),costPrice=Number(f.costPrice),sellingPrice=Number(f.sellingPrice),packSize=Number(f.packSize),packSellingPrice=Number(f.packSellingPrice||0);
    if(!Number.isFinite(packSize)||packSize<=0){setMsg("Package size must be greater than zero.");return}
    if([stockQty,costPrice,sellingPrice,packSellingPrice].some(x=>!Number.isFinite(x)||x<0)){setMsg("Enter valid non-negative stock and prices.");return}
    try{
      const body={...f,stockQty,costPrice,sellingPrice,packSize,packSellingPrice};
      if(editing)await api("/api/items/"+editing,{method:"PUT",body:JSON.stringify(body)});
      else await api("/api/items",{method:"POST",body:JSON.stringify(body)});
      setF(blank);setEditing(null);setMsg("Saved successfully.");onSaved();
    }catch(e:any){setMsg(e.message)}
  }

  const ins=items.filter(i=>i.stockQty>0),outs=items.filter(i=>i.stockQty<=0),visible=filter==="in"?ins:filter==="out"?outs:items;

  return <div>
    <div className="metrics"><M l="Total items" v={String(items.length)}/><M l="In stock" v={String(ins.length)}/><M l="Out of stock" v={String(outs.length)}/></div>
    <div className="grid">
      {owner&&<section className="card form"><h2>{editing?"Update item":"Add farm item"}</h2>
        <form onSubmit={submit}>
          <label>Item name<input required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label>
          <div className="two">
            <label>Category<select value={f.category} onChange={e=>setF({...f,category:e.target.value})}>{cats.map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Base unit<input required placeholder="kg, litre, piece, bottle..." value={f.unit} onChange={e=>setF({...f,unit:e.target.value})}/></label>
          </div>
          <label>Available stock (base units)<input type="number" min="0" step="0.001" required value={f.stockQty} onChange={e=>setF({...f,stockQty:e.target.value})}/></label>
          <div className="two">
            <label>Buying cost per {f.unit||"unit"} (KES)<input type="number" min="0" step="0.01" required value={f.costPrice} onChange={e=>setF({...f,costPrice:e.target.value})}/></label>
            <label>Selling price per {f.unit||"unit"} (KES)<input type="number" min="0" step="0.01" required value={f.sellingPrice} onChange={e=>setF({...f,sellingPrice:e.target.value})}/></label>
          </div>
          <h3>Package settings</h3>
          <div className="two">
            <label>Package name<input required placeholder="bag, bottle, box..." value={f.packLabel} onChange={e=>setF({...f,packLabel:e.target.value})}/></label>
            <label>Quantity per package<input type="number" min="0.001" step="0.001" required value={f.packSize} onChange={e=>setF({...f,packSize:e.target.value})}/></label>
          </div>
          <label>Price for one complete package (KES)<input type="number" min="0" step="0.01" value={f.packSellingPrice} onChange={e=>setF({...f,packSellingPrice:e.target.value})}/></label>
          <p className="hint">Leave the package price blank or zero to calculate it using the base-unit selling price.</p>
          <div className="two">
            <button className="primary">{editing?"Save changes":"Add item"}</button>
            {editing&&<button type="button" onClick={()=>{setEditing(null);setF(blank);setMsg("")}}>Cancel</button>}
          </div>
          {msg&&<div className={msg.startsWith("Saved")?"success":"error"}>{msg}</div>}
        </form>
      </section>}

      <section className="card"><h2>Stock list</h2>
        <div className="filters">
          <button className={filter==="all"?"primary":""} onClick={()=>setFilter("all")}>All ({items.length})</button>
          <button className={filter==="in"?"primary":""} onClick={()=>setFilter("in")}>In stock ({ins.length})</button>
          <button className={filter==="out"?"primary":""} onClick={()=>setFilter("out")}>Out ({outs.length})</button>
        </div>
        <div className="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>Stock</th><th>Cost / unit</th><th>Sell / unit</th><th>Status</th>{owner&&<th></th>}</tr></thead>
          <tbody>{visible.map(i=><tr key={i.id}>
            <td>{i.name}<small style={{display:"block"}}>{i.packLabel}: {i.packSize} {i.unit}</small></td>
            <td>{i.category}</td>
            <td>{i.stockQty} {i.unit}<small style={{display:"block"}}>{i.packSize>0?(i.stockQty/i.packSize).toFixed(2):"0"} {i.packLabel}(s)</small></td>
            <td>{money(i.costPrice)}</td><td>{money(i.sellingPrice)}</td>
            <td><span className={`badge ${i.stockQty>0?"in":"out"}`}>{i.stockQty>0?"IN STOCK":"OUT OF STOCK"}</span></td>
            {owner&&<td><button onClick={()=>{setEditing(i.id);setMsg("");setF({
              name:i.name,category:i.category,unit:i.unit,stockQty:String(i.stockQty),costPrice:String(i.costPrice),sellingPrice:String(i.sellingPrice),
              packLabel:i.packLabel||"pack",packSize:String(i.packSize||1),packSellingPrice:String(i.packSellingPrice||"")
            })}}>Edit</button></td>}
          </tr>)}</tbody></table></div>
      </section>
    </div>
  </div>
}

function Report({s,tx,date}:{s:any;tx:Tx[];date:string}){return <section className="card"><div className="report-head"><div><h2>Daily Profit & Loss</h2><p>{date}</p></div><button onClick={()=>window.print()}>Print</button></div><div className="report"><div>Sales<b>{money(s.sales)}</b></div><div>Cost of goods sold<b>{money(s.cogs)}</b></div><div>Expenses<b>{money(s.expenses)}</b></div><div>{s.netProfit>=0?"Net profit":"Net loss"}<b>{money(Math.abs(s.netProfit))}</b></div></div><Table tx={tx}/></section>}
function Table({tx}:{tx:Tx[]}){return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Item</th><th>Qty</th><th>Amount</th><th>Payment</th></tr></thead><tbody>{tx.map(t=><tr key={t.id}><td>{t.date}</td><td>{t.type}</td><td>{t.itemName||t.notes||"—"}</td><td>{t.quantity||"—"}</td><td>{money(t.amount)}</td><td>{t.paymentMethod}</td></tr>)}</tbody></table></div>}

function Requests({user}:{user:User}){
  const [requests,setRequests]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [msg,setMsg]=useState("");
  const [form,setForm]=useState({
    name:user.name||"",
    email:user.email||"",
    role:"worker"
  });

  async function load(){
    try{
      setLoading(true);
      const data=await api<{requests:any[]}>("/api/access-requests");
      setRequests(data.requests||[]);
      setMsg("");
    }catch(e:any){
      setMsg(e.message);
    }finally{
      setLoading(false);
    }
  }

  useEffect(()=>{
    load();
  },[]);

  async function submit(e:FormEvent){
    e.preventDefault();

    try{
      setMsg("");

      await api("/api/access-requests",{
        method:"POST",
        body:JSON.stringify({
          name:form.name,
          email:form.email,
          role:form.role
        })
      });

      setMsg("Access request submitted successfully.");
      setForm({
        name:user.name||"",
        email:user.email||"",
        role:"worker"
      });
      await load();
    }catch(e:any){
      setMsg(e.message);
    }
  }

  async function review(
    id:string,
    action:"approve"|"reject",
    approvedRole:"owner"|"worker"
  ){
    try{
      setMsg("");

      const result=await api<{message:string}>(
        `/api/access-requests/${id}`,
        {
          method:"PATCH",
          body:JSON.stringify({
            action,
            approvedRole
          })
        }
      );

      setMsg(result.message);
      await load();
    }catch(e:any){
      setMsg(e.message);
    }
  }

  const pending=requests.filter(
    x=>x.status==="pending"
  );

  return (
    <section className="panel requests-page">
      <div className="section-head">
        <div>
          <div className="eyebrow">Access management</div>
          <h2>
            {user.role==="owner"
              ? "Access requests"
              : "Request access"}
          </h2>

          <p>
            {user.role==="owner"
              ? "Review new access requests and decide the final role before approving."
              : "Request Employee or Owner access to this business."}
          </p>
        </div>

        {user.role==="owner"&&(
          <span className="status-pill">
            {pending.length} pending
          </span>
        )}
      </div>

      {msg&&(
        <div className="notice">
          {msg}
        </div>
      )}

      {user.role!=="owner"&&(
        <form className="card-form" onSubmit={submit}>
          <div className="form-grid">
            <label>
              Full name
              <input
                value={form.name}
                onChange={e=>
                  setForm({
                    ...form,
                    name:e.target.value
                  })
                }
                required
              />
            </label>

            <label>
              Email address
              <input
                type="email"
                value={form.email}
                onChange={e=>
                  setForm({
                    ...form,
                    email:e.target.value
                  })
                }
                required
              />
            </label>

            <label>
              Requested role
              <select
                value={form.role}
                onChange={e=>
                  setForm({
                    ...form,
                    role:e.target.value
                  })
                }
              >
                <option value="worker">
                  Employee
                </option>
                <option value="owner">
                  Owner
                </option>
              </select>
            </label>
          </div>

          <button className="primary" type="submit">
            Submit access request
          </button>
        </form>
      )}

      {user.role==="owner"&&(
        <div className="request-list">
          {loading&&(
            <div className="empty-state">
              Loading access requests…
            </div>
          )}

          {!loading&&!requests.length&&(
            <div className="empty-state">
              No access requests yet.
            </div>
          )}

          {!loading&&requests.map(request=>(
            <RequestCard
              key={request.id}
              request={request}
              onReview={review}
            />
          ))}
        </div>
      )}

      {user.role!=="owner"&&(
        <div className="request-list">
          {requests.map(request=>(
            <div
              key={request.id}
              className="request-card"
            >
              <div>
                <strong>
                  {request.name}
                </strong>

                <span>
                  {request.email}
                </span>
              </div>

              <div className="request-meta">
                <span>
                  Requested:
                  {" "}
                  {request.requested_role==="owner"
                    ? "Owner"
                    : "Employee"}
                </span>

                <span className={`status-pill ${request.status}`}>
                  {request.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function RequestCard({
  request,
  onReview
}:{
  request:any;
  onReview:(
    id:string,
    action:"approve"|"reject",
    approvedRole:"owner"|"worker"
  )=>void;
}){
  const [role,setRole]=useState<"owner"|"worker">(
    request.requested_role==="owner"
      ? "owner"
      : "worker"
  );

  return (
    <div className="request-card">
      <div className="request-main">
        <div className="request-avatar">
          {String(request.name||"?")
            .charAt(0)
            .toUpperCase()}
        </div>

        <div>
          <strong>
            {request.name}
          </strong>

          <span>
            {request.email}
          </span>

          <small>
            Requested:
            {" "}
            {request.requested_role==="owner"
              ? "Owner"
              : "Employee"}
          </small>
        </div>
      </div>

      <div className="request-actions">
        {request.status==="pending" ? (
          <>
            <label>
              Final role
              <select
                value={role}
                onChange={e=>
                  setRole(
                    e.target.value as
                      "owner"|"worker"
                  )
                }
              >
                <option value="worker">
                  Employee
                </option>

                <option value="owner">
                  Owner
                </option>
              </select>
            </label>

            <button
              className="primary"
              onClick={()=>
                onReview(
                  request.id,
                  "approve",
                  role
                )
              }
            >
              Approve
            </button>

            <button
              className="danger"
              onClick={()=>
                onReview(
                  request.id,
                  "reject",
                  role
                )
              }
            >
              Reject
            </button>
          </>
        ) : (
          <span
            className={`status-pill ${request.status}`}
          >
            {request.status}
            {request.approved_role
              ? ` • ${
                  request.approved_role==="owner"
                    ? "Owner"
                    : "Employee"
                }`
              : ""}
          </span>
        )}
      </div>
    </div>
  );
}

function Team({
  user
}:{
  user:User
}){
  const [f,setF]=useState({
    name:"",
    email:"",
    role:"worker"
  });

  const [members,setMembers]=useState<any[]>([]);
  const [msg,setMsg]=useState("");
  const [loading,setLoading]=useState(false);

  async function loadMembers(){
    try{
      const r=await api<{members:any[]}>("/api/members");
      setMembers(r.members||[]);
    }catch(e:any){
      setMsg(e.message);
    }
  }

  useEffect(()=>{
    loadMembers();
  },[]);

  async function submit(e:FormEvent){
    e.preventDefault();
    setMsg("");
    setLoading(true);

    try{
      const r=await api<{message?:string}>(
        "/api/members",
        {
          method:"POST",
          body:JSON.stringify({
            name:f.name,
            email:f.email,
            role:f.role
          })
        }
      );

      setF({
        name:"",
        email:"",
        role:"worker"
      });

      setMsg(
        r.message ||
        `${f.role==="owner"?"Owner":"Employee"} invitation sent successfully.`
      );

      await loadMembers();
    }catch(e:any){
      setMsg(e.message);
    }finally{
      setLoading(false);
    }
  }

  async function removeMember(member:any){
    const label =
      member.role==="owner"
        ? "owner"
        : "employee";

    const confirmed=window.confirm(
      `Remove ${member.name} (${label})?\n\n`+
      `Their account will be deactivated and they will no longer be able to log in. `+
      `Business records and audit history will be preserved.`
    );

    if(!confirmed) return;

    try{
      setMsg("");

      await api(
        `/api/members/${member.id}`,
        {
          method:"DELETE"
        }
      );

      setMsg(`${member.name} has been removed.`);
      await loadMembers();
    }catch(e:any){
      setMsg(e.message);
    }
  }

  return <section className="card form">

    <div style={{
      display:"flex",
      justifyContent:"space-between",
      gap:16,
      alignItems:"flex-start",
      flexWrap:"wrap"
    }}>
      <div>
        <h2>Team access</h2>

        <p>
          Add employees or additional owners.
          Invitations are sent by email and each member
          creates their own password.
        </p>
      </div>

      <div className="badge in">
        {members.length} member{members.length===1?"":"s"}
      </div>
    </div>

    <form onSubmit={submit}>

      <label>
        Name
        <input
          required
          value={f.name}
          onChange={
            e=>setF({
              ...f,
              name:e.target.value
            })
          }
        />
      </label>

      <label>
        Email
        <input
          type="email"
          required
          value={f.email}
          onChange={
            e=>setF({
              ...f,
              email:e.target.value
            })
          }
        />
      </label>

      <label>
        Role
        <select
          value={f.role}
          onChange={
            e=>setF({
              ...f,
              role:e.target.value
            })
          }
        >
          <option value="worker">
            Employee
          </option>

          <option value="owner">
            Owner
          </option>
        </select>
      </label>

      <button
        className="primary"
        disabled={loading}
      >
        {loading
          ? "Sending invitation..."
          : `Send ${f.role==="owner"?"owner":"employee"} invitation`
        }
      </button>

      {msg&&
        <div className={
          msg.toLowerCase().includes("sent") ||
          msg.toLowerCase().includes("removed")
            ? "success"
            : "error"
        }>
          {msg}
        </div>
      }

    </form>

    <div style={{marginTop:32}}>

      <div style={{
        display:"flex",
        justifyContent:"space-between",
        alignItems:"center",
        gap:12,
        marginBottom:14
      }}>
        <div>
          <h3 style={{marginBottom:4}}>
            Team members
          </h3>

          <p style={{margin:0}}>
            Manage employee and owner access.
          </p>
        </div>
      </div>

      <div className="table-wrap">
        <table>

          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Permissions</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>

            {members.map(member=>(
              <tr key={member.id}>

                <td>
                  <strong>
                    {member.name}
                  </strong>
                </td>

                <td>
                  {member.email}
                </td>

                <td>
                  <span className={
                    `badge ${
                      member.role==="owner"
                        ? "in"
                        : ""
                    }`
                  }>
                    {member.role==="owner"
                      ? "OWNER"
                      : "EMPLOYEE"
                    }
                  </span>
                </td>

                <td>
                  <span className={
                    `badge ${
                      member.isActive
                        ? "in"
                        : "out"
                    }`
                  }>
                    {member.isActive
                      ? "ACTIVE"
                      : "REMOVED"
                    }
                  </span>
                </td>

                <td>
                  {member.role==="owner"
                    ? "Full access"
                    : `${(member.permissions||[]).length} permissions`
                  }
                </td>

                <td>
                  {member.id===user?.id
                    ? <span className="hint">
                        Current account
                      </span>
                    : member.isActive
                      ? (
                        <button
                          type="button"
                          onClick={()=>
                            removeMember(member)
                          }
                        >
                          Remove
                        </button>
                      )
                      : (
                        <span className="hint">
                          Removed
                        </span>
                      )
                  }
                </td>

              </tr>
            ))}

            {!members.length&&(
              <tr>
                <td colSpan={6}>
                  No team members found.
                </td>
              </tr>
            )}

          </tbody>

        </table>
      </div>

    </div>

  </section>
}
