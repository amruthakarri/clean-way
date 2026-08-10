import React, { useEffect, useState } from "react";
import axios from "axios";
import { Routes, Route, Link, useNavigate } from "react-router-dom";

const API = "http://localhost:5000";

function Navbar() {
  const user = JSON.parse(localStorage.getItem("cleanUser") || "null");
  const nav = useNavigate();
  return <nav>
    <Link to="/"><b>Clean Way</b></Link>
    <span>
      {user && user.role === "citizen" && <><Link to="/report">Report Issue</Link><Link to="/my-reports">My Reports</Link></>}
      {user && user.role === "admin" && <Link to="/admin">Admin Dashboard</Link>}
      {!user ? <Link to="/login">Login</Link> : <button onClick={()=>{localStorage.removeItem("cleanUser");nav("/login")}}>Logout</button>}
    </span>
  </nav>;
}

function Home() {
  return <div className="container hero">
    <h1>Clean Way</h1>
    <p>Report and track street sanitation issues in your community.</p>
    <Link className="btn" to="/report">Report an Issue</Link>
  </div>;
}

function Login() {
  const [form,setForm]=useState({email:"",password:""});
  const nav=useNavigate();
  const submit=async e=>{
    e.preventDefault();
    try {
      const {data}=await axios.post(`${API}/api/auth/login`,form);
      localStorage.setItem("cleanUser",JSON.stringify(data));
      nav(data.role==="admin"?"/admin":"/my-reports");
    } catch(e){ alert(e.response?.data?.message || "Login failed"); }
  };
  return <Form title="Login" onSubmit={submit}>
    <input placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
    <input type="password" placeholder="Password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
    <button>Login</button>
    <p>Admin: admin@cleanway.com / admin123</p>
    <Link to="/register">Create account</Link>
  </Form>;
}

function Register() {
  const [form,setForm]=useState({name:"",email:"",password:""});
  const nav=useNavigate();
  const submit=async e=>{
    e.preventDefault();
    try { await axios.post(`${API}/api/auth/register`,form); alert("Registered"); nav("/login"); }
    catch(e){alert(e.response?.data?.message || "Registration failed");}
  };
  return <Form title="Register" onSubmit={submit}>
    <input placeholder="Name" onChange={e=>setForm({...form,name:e.target.value})}/>
    <input placeholder="Email" onChange={e=>setForm({...form,email:e.target.value})}/>
    <input type="password" placeholder="Password" onChange={e=>setForm({...form,password:e.target.value})}/>
    <button>Register</button>
  </Form>;
}

function Report() {
  const user=JSON.parse(localStorage.getItem("cleanUser")||"null");
  const [form,setForm]=useState({title:"",description:"",latitude:"",longitude:"",image:null});
  const submit=async e=>{
    e.preventDefault();
    if(!user)return alert("Login first");
    const fd=new FormData();
    Object.entries(form).forEach(([k,v])=>fd.append(k,v));
    fd.append("user_id",user.id);
    try { await axios.post(`${API}/api/reports`,fd); alert("Report submitted"); setForm({title:"",description:"",latitude:"",longitude:"",image:null}); }
    catch(e){alert("Could not submit");}
  };
  const location=()=>navigator.geolocation.getCurrentPosition(
    p=>setForm({...form,latitude:p.coords.latitude,longitude:p.coords.longitude}),
    ()=>alert("Location permission denied")
  );
  return <Form title="Report Sanitation Issue" onSubmit={submit}>
    <input placeholder="Issue title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
    <textarea placeholder="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
    <input type="file" accept="image/*" onChange={e=>setForm({...form,image:e.target.files[0]})}/>
    <button type="button" onClick={location}>Get My Location</button>
    <input placeholder="Latitude" value={form.latitude} readOnly/>
    <input placeholder="Longitude" value={form.longitude} readOnly/>
    <button>Submit Report</button>
  </Form>;
}

function MyReports() {
  const user=JSON.parse(localStorage.getItem("cleanUser")||"null");
  const [rows,setRows]=useState([]);
  useEffect(()=>{if(user)axios.get(`${API}/api/reports/user/${user.id}`).then(r=>setRows(r.data));},[]);
  return <div className="container"><h2>My Reports</h2>{rows.map(r=><Card key={r.id} r={r}/>)}</div>;
}

function Admin() {
  const [rows,setRows]=useState([]);
  const load=()=>axios.get(`${API}/api/reports`).then(r=>setRows(r.data));
  useEffect(load,[]);
  const status=async(id,s)=>{await axios.put(`${API}/api/reports/${id}/status`,{status:s});load();};
  return <div className="container"><h2>Admin Dashboard</h2>
    <p>Total: {rows.length} | Pending: {rows.filter(r=>r.status==="Pending").length} | Resolved: {rows.filter(r=>r.status==="Resolved").length}</p>
    {rows.map(r=><div className="card" key={r.id}>
      <h3>{r.title}</h3><p>{r.description}</p><p>Citizen: {r.citizen_name}</p>
      <p>Status: <b>{r.status}</b></p>
      {r.image && <img className="issue-img" src={`${API}${r.image}`}/>}
      {r.latitude && <p>Location: {r.latitude}, {r.longitude}</p>}
      <button onClick={()=>status(r.id,"In Progress")}>In Progress</button>
      <button onClick={()=>status(r.id,"Resolved")}>Resolved</button>
    </div>)}
  </div>;
}

function Card({r}) {
  return <div className="card"><h3>{r.title}</h3><p>{r.description}</p><p>Status: <b>{r.status}</b></p>
    {r.image&&<img className="issue-img" src={`${API}${r.image}`}/>}
    {r.latitude&&<p>Location: {r.latitude}, {r.longitude}</p>}
  </div>;
}
function Form({title,onSubmit,children}) { return <div className="container form"><h2>{title}</h2><form onSubmit={onSubmit}>{children}</form></div>; }

export default function App(){
  return <><Navbar/><Routes>
    <Route path="/" element={<Home/>}/><Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/><Route path="/report" element={<Report/>}/>
    <Route path="/my-reports" element={<MyReports/>}/><Route path="/admin" element={<Admin/>}/>
  </Routes></>;
}
