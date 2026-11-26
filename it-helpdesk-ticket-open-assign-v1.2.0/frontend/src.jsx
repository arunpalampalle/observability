import React,{useEffect,useState} from "react";
import{createRoot}from"react-dom/client";
import{Ticket,Plus,RefreshCw,LifeBuoy,CheckCircle2,Clock3,AlertTriangle,Users,LayoutDashboard,ShieldCheck,LogOut}from"lucide-react";
import"./style.css";

const API=import.meta.env.VITE_API_URL||"";
const STATUSES=["open","in_progress","waiting_on_user","resolved","closed"];
const PRIORITIES=["low","medium","high","urgent"];
const ROLES=["requester","agent","admin"];

function App(){
 const[token,setToken]=useState(localStorage.getItem("hd_token")||"");
 const[user,setUser]=useState(null),[tickets,setTickets]=useState([]),[stats,setStats]=useState({}),[users,setUsers]=useState([]);
 const[tab,setTab]=useState("overview"),[login,setLogin]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[selectedTicket,setSelectedTicket]=useState(null);
 const[form,setForm]=useState({name:"",email:"",password:""});
 const[newTicket,setNewTicket]=useState({title:"",description:"",category:"General",priority:"medium"});
 const call=async(path,opts={})=>{const r=await fetch(API+path,{...opts,headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...(opts.headers||{})}});const d=await r.json();if(!r.ok)throw Error(d.error||"Request failed");return d};
 const refresh=async()=>{if(!token)return;try{const[u,t,s]=await Promise.all([call("/api/me"),call("/api/tickets"),call("/api/dashboard")]);setUser(u);setTickets(t);setStats(s);if(u.role==="admin"){const people=await call("/api/users");setUsers(people)}}catch(e){setError(e.message)}};
 useEffect(()=>{refresh()},[token]);
 const submitAuth=async e=>{e.preventDefault();setBusy(true);setError("");try{if(login){const d=await call("/api/auth/login",{method:"POST",body:JSON.stringify({email:form.email,password:form.password})});localStorage.setItem("hd_token",d.token);setToken(d.token)}else{await call("/api/auth/register",{method:"POST",body:JSON.stringify(form)});setLogin(true);setError("Account created. Please sign in.")}}catch(e){setError(e.message)}finally{setBusy(false)}};
 const createTicket=async e=>{e.preventDefault();try{await call("/api/tickets",{method:"POST",body:JSON.stringify(newTicket)});setNewTicket({title:"",description:"",category:"General",priority:"medium"});setNotice("Ticket created successfully.");refresh()}catch(e){setError(e.message)}};
 const openTicket=async(id)=>{try{const t=await call("/api/tickets/"+id);setSelectedTicket(t);setError("")}catch(e){setError(e.message)}};
 const updateTicket=async(id,patch)=>{try{await call("/api/tickets/"+id,{method:"PATCH",body:JSON.stringify(patch)});setNotice("Ticket #"+id+" updated.");const fresh=await call("/api/tickets/"+id);setSelectedTicket(fresh);refresh()}catch(e){setError(e.message)}};
 const updateRole=async(id,role)=>{try{await call("/api/users/"+id+"/role",{method:"PATCH",body:JSON.stringify({role})});setNotice("User role updated.");refresh()}catch(e){setError(e.message)}};
 const logout=()=>{localStorage.removeItem("hd_token");setToken("");setUser(null);setTickets([]);setUsers([])};
 if(!token)return <main className="auth"><section className="authbox"><div className="brand"><LifeBuoy/> HelpDesk</div><h1>{login?"Welcome back":"Create your account"}</h1><p>IT support, made simple.</p><form onSubmit={submitAuth}>{!login&&<input placeholder="Full name" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>}<input type="email" placeholder="Email address" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/><input type="password" placeholder="Password (10+ characters)" minLength="10" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button disabled={busy}>{busy?"Please wait":login?"Sign in":"Register"}</button></form><button className="link" onClick={()=>setLogin(!login)}>{login?"New here? Create an account":"Already registered? Sign in"}</button>{error&&<p className="error">{error}</p>}</section></main>;

 const isAdmin=user?.role==="admin";
 const isStaff=["admin","agent"].includes(user?.role);
 return <main className="layout">
  <aside><div className="brand"><LifeBuoy/> HelpDesk</div><p className="muted">SUPPORT WORKSPACE</p>
   {isAdmin?<><button className={"nav "+(tab==="overview"?"active":"")} onClick={()=>setTab("overview")}><LayoutDashboard/> Overview</button><button className={"nav "+(tab==="tickets"?"active":"")} onClick={()=>setTab("tickets")}><Ticket/> All tickets</button><button className={"nav "+(tab==="users"?"active":"")} onClick={()=>setTab("users")}><Users/> User management</button></>:<button className="nav active"><Ticket/> Tickets</button>}
   <div className="profile"><div className="avatar">{user?.name?.[0]||"U"}</div><div className="profiletext"><b>{user?.name}</b><small>{user?.role}</small></div><button className="logout" onClick={logout} title="Logout"><LogOut size={17}/></button></div>
  </aside>
  <section className="content">
   <header><div><span className="eyebrow">{isAdmin?"ADMINISTRATION":isStaff?"SUPPORT WORKSPACE":"OVERVIEW"}</span><h1>{isAdmin?(tab==="users"?"User management":tab==="tickets"?"Ticket management":"Admin dashboard"):"Support dashboard"}</h1><p>{isAdmin?"Manage users, ticket assignments and service operations.":"Track requests and keep issues moving."}</p></div><button className="secondary" onClick={refresh}><RefreshCw size={16}/> Refresh</button></header>
   {error&&<div className="notice errornotice">{error}<button onClick={()=>setError("")}>Dismiss</button></div>}{notice&&<div className="notice successnotice">{notice}<button onClick={()=>setNotice("")}>Dismiss</button></div>}
   {isAdmin&&tab==="users"?<UsersPanel users={users} updateRole={updateRole}/>:
    <><div className="stats"><Stat icon={<Ticket/>}label="Total tickets"v={stats.total||0}/><Stat icon={<Clock3/>}label="Open"v={stats.open_count||0}/><Stat icon={<AlertTriangle/>}label="In progress"v={stats.in_progress_count||0}/><Stat icon={<CheckCircle2/>}label="Resolved"v={stats.resolved_count||0}/></div>
    {isAdmin||isStaff?<TicketsPanel tickets={tickets} users={users} updateTicket={updateTicket} openTicket={openTicket}/>:
     <div className="columns"><section className="panel"><h2><Plus size={18}/> Create a ticket</h2><form onSubmit={createTicket}><input placeholder="Issue title" required value={newTicket.title} onChange={e=>setNewTicket({...newTicket,title:e.target.value})}/><textarea placeholder="Describe the issue and what you were doing..." required rows="5" value={newTicket.description} onChange={e=>setNewTicket({...newTicket,description:e.target.value})}/><div className="fields"><select value={newTicket.category} onChange={e=>setNewTicket({...newTicket,category:e.target.value})}><option>General</option><option>Hardware</option><option>Software</option><option>Network</option><option>Access</option><option>Email</option></select><select value={newTicket.priority} onChange={e=>setNewTicket({...newTicket,priority:e.target.value})}><option value="low">Low priority</option><option value="medium">Medium priority</option><option value="high">High priority</option><option value="urgent">Urgent</option></select></div><button>Create ticket</button></form></section><TicketList tickets={tickets}/></div>}
    </>}
  </section>
  {selectedTicket&&<TicketModal ticket={selectedTicket} agents={users.filter(u=>["agent","admin"].includes(u.role))} onClose={()=>setSelectedTicket(null)} onUpdate={updateTicket}/>}
 </main>;
}
function Stat({icon,label,v}){return <div className="stat"><div className="staticon">{icon}</div><div><span>{label}</span><b>{v}</b></div></div>}
function TicketList({tickets}){return <section className="panel ticketpanel"><div className="panelhead"><h2>My recent tickets</h2><span>{tickets.length} records</span></div>{tickets.length===0?<div className="empty"><Ticket size={30}/><b>No tickets yet</b><span>Create your first support request.</span></div>:tickets.map(t=><article className="ticketrow" key={t.id}><div className="ticketicon"><Ticket size={18}/></div><div className="ticketinfo"><b>#{t.id} · {t.title}</b><span>{t.category} · {new Date(t.created_at).toLocaleDateString()}</span></div><div className="tags"><span className={"tag "+t.priority}>{t.priority}</span><span className={"tag "+t.status}>{t.status.replaceAll("_"," ")}</span></div></article>)}</section>}
function TicketsPanel({tickets,users,updateTicket,openTicket}){
 return <section className="panel ticketpanel"><div className="panelhead"><h2>All support tickets</h2><span>{tickets.length} records</span></div>
 {tickets.length===0?<div className="empty"><Ticket size={30}/><b>No tickets found</b><span>Tickets submitted by requesters will appear here.</span></div>:
 <div className="tablewrap"><table className="admintable"><thead><tr><th>Ticket</th><th>Requester</th><th>Priority</th><th>Status</th><th>Assigned agent</th><th>Action</th></tr></thead><tbody>{tickets.map(t=><tr key={t.id}><td><b>#{t.id} {t.title}</b><small>{t.category} · {new Date(t.created_at).toLocaleDateString()}</small></td><td>{t.requester_name}</td><td><span className={"tag "+t.priority}>{t.priority}</span></td><td><span className={"tag "+t.status}>{t.status.replaceAll("_"," ")}</span></td><td>{t.assigned_to ? (users.find(u=>Number(u.id)===Number(t.assigned_to))?.name || "Assigned") : "Unassigned"}</td><td><button className="viewticket" onClick={()=>openTicket(t.id)}>Open ticket</button></td></tr>)}</tbody></table></div>}
 </section>;
}
function TicketModal({ticket,agents,onClose,onUpdate}){
 const[status,setStatus]=useState(ticket.status),[priority,setPriority]=useState(ticket.priority),[assignee,setAssignee]=useState(ticket.assigned_to?String(ticket.assigned_to):"");
 useEffect(()=>{setStatus(ticket.status);setPriority(ticket.priority);setAssignee(ticket.assigned_to?String(ticket.assigned_to):"")},[ticket.id,ticket.status,ticket.priority,ticket.assigned_to]);
 return <div className="modalback" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="ticketmodal"><div className="modalhead"><div><span className="eyebrow">TICKET #{ticket.id}</span><h2>{ticket.title}</h2></div><button className="modalclose" onClick={onClose}>×</button></div>
  <div className="ticketmeta"><span>{ticket.category}</span><span>Created {new Date(ticket.created_at).toLocaleString()}</span></div>
  <h3>Description</h3><p className="ticketdescription">{ticket.description}</p>
  <div className="detailgrid"><div><label>Requester</label><b>{ticket.requester_name}</b><small>{ticket.requester_email}</small></div><div><label>Current assignee</label><b>{ticket.assigned_agent_name||"Unassigned"}</b></div></div>
  <div className="modalcontrols"><div><label>Status</label><select value={status} onChange={e=>setStatus(e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></div><div><label>Priority</label><select value={priority} onChange={e=>setPriority(e.target.value)}>{PRIORITIES.map(p=><option key={p} value={p}>{p}</option>)}</select></div><div><label>Assign to agent</label><select value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="">Unassigned</option>{agents.map(a=><option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}</select></div></div>
  <div className="modalactions"><button className="secondary" onClick={onClose}>Close</button><button onClick={()=>onUpdate(ticket.id,{status,priority,assigned_to:assignee?Number(assignee):null})}>Save changes</button></div>
 </section></div>;
}
function UsersPanel({users,updateRole}){return <section className="panel ticketpanel"><div className="panelhead"><h2><ShieldCheck size={18}/> Registered users</h2><span>{users.length} users</span></div><div className="tablewrap"><table className="admintable"><thead><tr><th>User</th><th>Email</th><th>Current role</th><th>Change role</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><b>{u.name}</b><small>User ID: {u.id}</small></td><td>{u.email}</td><td><span className={"rolepill "+u.role}>{u.role}</span></td><td><select value={u.role} onChange={e=>updateRole(u.id,e.target.value)}><option value="requester">Requester</option><option value="agent">Agent</option><option value="admin">Admin</option></select></td></tr>)}</tbody></table></div><p className="helper">For security, you cannot change your own role. At least one administrator must remain active.</p></section>}
createRoot(document.getElementById("root")).render(<App/>);
