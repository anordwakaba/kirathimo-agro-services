import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { pool, query } from "./db.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");

app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === "production" ? (process.env.FRONTEND_URL || false) : true,
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));

const roles = {
  owner: ["owner","manager","cashier","storekeeper"],
  manager: ["manager","cashier","storekeeper"],
  cashier: ["cashier"],
  storekeeper: ["storekeeper"]
};

function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Please sign in." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { return res.status(401).json({ error: "Session expired. Please sign in again." }); }
}
const allow = (...allowed) => (req,res,next) => {
  if (!req.user || !allowed.includes(req.user.role)) return res.status(403).json({ error: "You do not have permission for this action." });
  next();
};
const wrap = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const money = v => Number(v || 0);
async function audit(user, action, entity, entityId, details = {}) {
  await query("INSERT INTO audit_log(staff_id,action,entity,entity_id,details) VALUES($1,$2,$3,$4,$5)", [user?.id,action,entity,String(entityId ?? ""),JSON.stringify(details)]);
}

app.get("/api/health", (_req,res) => res.json({ ok: true, service: "kirathimo-api" }));

app.post("/api/auth/login", wrap(async (req,res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const result = await query("SELECT id,full_name,email,password_hash,role,active FROM staff WHERE email=$1", [email]);
  const user = result.rows[0];
  if (!user || !user.active || !(await bcrypt.compare(password,user.password_hash))) return res.status(401).json({ error: "Invalid email or password." });
  const token = jwt.sign({ id:user.id, name:user.full_name, email:user.email, role:user.role }, JWT_SECRET, { expiresIn:"12h" });
  res.json({ token, user:{ id:user.id,name:user.full_name,email:user.email,role:user.role } });
}));
app.get("/api/auth/me", auth, wrap(async (req,res) => {
  const r = await query("SELECT id,full_name AS name,email,role FROM staff WHERE id=$1 AND active=true",[req.user.id]);
  if (!r.rows[0]) return res.status(401).json({error:"Account unavailable."});
  res.json({user:r.rows[0]});
}));

app.get("/api/dashboard", auth, wrap(async (_req,res) => {
  const [sales, expenses, products, agency, cash, todaySales, commissions] = await Promise.all([
    query("SELECT COALESCE(SUM(total),0) total FROM sales WHERE created_at::date=CURRENT_DATE"),
    query("SELECT COALESCE(SUM(amount),0) total FROM expenses WHERE created_at::date=CURRENT_DATE"),
    query("SELECT COUNT(*) total, COUNT(*) FILTER(WHERE quantity<=reorder_level) low FROM products WHERE active=true"),
    query("SELECT COALESCE(SUM(amount) FILTER(WHERE status='successful'),0) volume, COALESCE(SUM(commission) FILTER(WHERE status='successful'),0) commissions, COUNT(*) FILTER(WHERE status='successful') transactions FROM agency_transactions WHERE created_at::date=CURRENT_DATE"),
    query("SELECT COALESCE(SUM(CASE WHEN movement_type IN ('opening','deposit') THEN amount ELSE -amount END),0) balance FROM cash_movements"),
    query("SELECT COUNT(*) count FROM sales WHERE created_at::date=CURRENT_DATE"),
    query("SELECT COALESCE(SUM(commission),0) total FROM agency_transactions WHERE created_at::date=CURRENT_DATE AND status='successful'")
  ]);
  res.json({
    todaySales:money(sales.rows[0].total), todayExpenses:money(expenses.rows[0].total),
    productCount:Number(products.rows[0].total), lowStock:Number(products.rows[0].low),
    agencyVolume:money(agency.rows[0].volume), agencyCommissions:money(agency.rows[0].commissions),
    agencyTransactions:Number(agency.rows[0].transactions), cashBalance:money(cash.rows[0].balance),
    salesCount:Number(todaySales.rows[0].count), commissionTotal:money(commissions.rows[0].total)
  });
}));

app.get("/api/products", auth, wrap(async (_req,res) => {
  const r = await query("SELECT * FROM products WHERE active=true ORDER BY name");
  res.json({items:r.rows});
}));
app.post("/api/products", auth, allow("owner","manager","storekeeper"), wrap(async (req,res) => {
  const b=req.body;
  if (!String(b.name||"").trim()) return res.status(400).json({error:"Product name is required."});
  const r=await query(
    `INSERT INTO products(sku,name,category,unit,buying_price,selling_price,quantity,reorder_level)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [b.sku||null,String(b.name).trim(),b.category||"General",b.unit||"pcs",money(b.buying_price),money(b.selling_price),money(b.quantity),money(b.reorder_level)]
  );
  await audit(req.user,"created","product",r.rows[0].id,{name:r.rows[0].name});
  res.status(201).json({item:r.rows[0]});
}));
app.patch("/api/products/:id", auth, allow("owner","manager","storekeeper"), wrap(async (req,res) => {
  const b=req.body;
  const r=await query(
    `UPDATE products SET sku=$1,name=$2,category=$3,unit=$4,buying_price=$5,selling_price=$6,reorder_level=$7,updated_at=NOW()
     WHERE id=$8 AND active=true RETURNING *`,
    [b.sku||null,b.name,b.category||"General",b.unit||"pcs",money(b.buying_price),money(b.selling_price),money(b.reorder_level),req.params.id]
  );
  if(!r.rows[0]) return res.status(404).json({error:"Product not found."});
  await audit(req.user,"updated","product",req.params.id);
  res.json({item:r.rows[0]});
}));

app.post("/api/purchases", auth, allow("owner","manager","storekeeper"), wrap(async (req,res) => {
  const {supplier,reference,items,notes}=req.body;
  if(!Array.isArray(items)||!items.length) return res.status(400).json({error:"Add at least one purchase item."});
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    let total=0, normalized=[];
    for(const item of items){
      const qty=money(item.quantity), cost=money(item.unit_cost);
      if(qty<=0||cost<0) throw new Error("Purchase quantities must be positive and costs cannot be negative.");
      const p=await client.query("SELECT id,name FROM products WHERE id=$1 AND active=true FOR UPDATE",[item.product_id]);
      if(!p.rows[0]) throw new Error("A selected product was not found.");
      total+=qty*cost; normalized.push({id:item.product_id,qty,cost});
    }
    const purchase=await client.query("INSERT INTO purchases(supplier,reference,total,notes,recorded_by) VALUES($1,$2,$3,$4,$5) RETURNING id",[supplier||null,reference||null,total,notes||null,req.user.id]);
    for(const it of normalized){
      await client.query("INSERT INTO purchase_items(purchase_id,product_id,quantity,unit_cost,line_total) VALUES($1,$2,$3,$4,$5)",[purchase.rows[0].id,it.id,it.qty,it.cost,it.qty*it.cost]);
      await client.query("UPDATE products SET quantity=quantity+$1,buying_price=$2,updated_at=NOW() WHERE id=$3",[it.qty,it.cost,it.id]);
    }
    await client.query("COMMIT");
    await audit(req.user,"recorded","purchase",purchase.rows[0].id,{total});
    res.status(201).json({id:purchase.rows[0].id,total});
  }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}));

app.post("/api/sales", auth, allow("owner","manager","cashier"), wrap(async (req,res) => {
  const {items,payment_method,cash_paid,mpesa_paid}=req.body;
  if(!Array.isArray(items)||!items.length) return res.status(400).json({error:"Add at least one item."});
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    let total=0, lines=[];
    for(const it of items){
      const qty=money(it.quantity);
      if(qty<=0) throw new Error("Sale quantities must be positive.");
      const p=await client.query("SELECT id,name,quantity,selling_price FROM products WHERE id=$1 AND active=true FOR UPDATE",[it.product_id]);
      if(!p.rows[0]) throw new Error("A selected product was not found.");
      const price=it.unit_price===undefined?money(p.rows[0].selling_price):money(it.unit_price);
      if(money(p.rows[0].quantity)<qty) throw new Error(`Insufficient stock for ${p.rows[0].name}. Available: ${p.rows[0].quantity}`);
      total+=qty*price; lines.push({id:p.rows[0].id,qty,price});
    }
    const cash=money(cash_paid), mpesa=money(mpesa_paid);
    if(Math.abs(cash+mpesa-total)>0.01) throw new Error("Cash and M-Pesa payments must equal the sale total.");
    const receipt="KIR-"+Date.now().toString(36).toUpperCase()+"-"+randomUUID().slice(0,5).toUpperCase();
    const sale=await client.query("INSERT INTO sales(receipt_no,subtotal,total,payment_method,cash_paid,mpesa_paid,recorded_by) VALUES($1,$2,$2,$3,$4,$5,$6) RETURNING id,receipt_no,total",[receipt,total,payment_method||"cash",cash,mpesa,req.user.id]);
    for(const it of lines){
      await client.query("INSERT INTO sale_items(sale_id,product_id,quantity,unit_price,line_total) VALUES($1,$2,$3,$4,$5)",[sale.rows[0].id,it.id,it.qty,it.price,it.qty*it.price]);
      await client.query("UPDATE products SET quantity=quantity-$1,updated_at=NOW() WHERE id=$2",[it.qty,it.id]);
    }
    if(cash>0) await client.query("INSERT INTO cash_movements(movement_type,amount,description,recorded_by) VALUES('deposit',$1,$2,$3)",[cash,`POS receipt ${receipt}`,req.user.id]);
    await client.query("COMMIT");
    await audit(req.user,"completed","sale",sale.rows[0].id,{receipt,total});
    res.status(201).json({sale:sale.rows[0]});
  }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}));

app.get("/api/sales", auth, wrap(async (_req,res)=>{
  const r=await query("SELECT s.*,st.full_name AS cashier FROM sales s LEFT JOIN staff st ON st.id=s.recorded_by ORDER BY s.created_at DESC LIMIT 200");
  res.json({items:r.rows});
}));

app.post("/api/agency", auth, allow("owner","manager","cashier"), wrap(async (req,res)=>{
  const b=req.body;
  const amount=money(b.amount), cashIn=money(b.cash_in), cashOut=money(b.cash_out), commission=money(b.commission);
  if(amount<=0) return res.status(400).json({error:"Amount must be greater than zero."});
  if(!["M-Pesa","Equity Bank","KCB","Co-operative Bank"].includes(b.provider)) return res.status(400).json({error:"Select a supported provider."});
  if(!["deposit","withdrawal","buy_goods","paybill","airtime","other"].includes(b.transaction_type)) return res.status(400).json({error:"Invalid transaction type."});
  const r=await query(
    `INSERT INTO agency_transactions(provider,outlet_name,agent_number,transaction_type,customer_reference,transaction_reference,amount,cash_in,cash_out,commission,status,notes,recorded_by)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [b.provider,b.outlet_name||"Main outlet",b.agent_number||null,b.transaction_type,b.customer_reference||null,b.transaction_reference||null,amount,cashIn,cashOut,commission,b.status||"successful",b.notes||null,req.user.id]
  );
  if((b.status||"successful")==="successful"){
    if(cashIn>0) await query("INSERT INTO cash_movements(movement_type,amount,description,recorded_by) VALUES('deposit',$1,$2,$3)",[cashIn,`${b.provider} agency transaction ${b.transaction_reference||r.rows[0].id}`,req.user.id]);
    if(cashOut>0) await query("INSERT INTO cash_movements(movement_type,amount,description,recorded_by) VALUES('withdrawal',$1,$2,$3)",[cashOut,`${b.provider} agency transaction ${b.transaction_reference||r.rows[0].id}`,req.user.id]);
  }
  await audit(req.user,"recorded","agency_transaction",r.rows[0].id,{provider:b.provider,amount,status:b.status||"successful"});
  res.status(201).json({item:r.rows[0]});
}));
app.get("/api/agency", auth, wrap(async (_req,res)=>{
  const r=await query("SELECT a.*,s.full_name AS cashier FROM agency_transactions a LEFT JOIN staff s ON s.id=a.recorded_by ORDER BY a.created_at DESC LIMIT 300");
  res.json({items:r.rows});
}));

app.post("/api/expenses", auth, allow("owner","manager"), wrap(async (req,res)=>{
  const b=req.body, amount=money(b.amount);
  if(!b.category||!b.description||amount<=0) return res.status(400).json({error:"Category, description and a positive amount are required."});
  const r=await query("INSERT INTO expenses(category,description,amount,payment_method,recorded_by) VALUES($1,$2,$3,$4,$5) RETURNING *",[b.category,b.description,amount,b.payment_method||"cash",req.user.id]);
  if((b.payment_method||"cash")==="cash") await query("INSERT INTO cash_movements(movement_type,amount,description,recorded_by) VALUES('withdrawal',$1,$2,$3)",[amount,`Expense: ${b.description}`,req.user.id]);
  await audit(req.user,"recorded","expense",r.rows[0].id,{amount});
  res.status(201).json({item:r.rows[0]});
}));
app.get("/api/expenses", auth, allow("owner","manager"), wrap(async (_req,res)=>{
  const r=await query("SELECT e.*,s.full_name AS recorded_by_name FROM expenses e LEFT JOIN staff s ON s.id=e.recorded_by ORDER BY e.created_at DESC LIMIT 200");
  res.json({items:r.rows});
}));

app.get("/api/team", auth, allow("owner","manager"), wrap(async (_req,res)=>{
  const r=await query("SELECT id,full_name,email,role,active,created_at FROM staff ORDER BY full_name");
  res.json({items:r.rows});
}));
app.post("/api/team", auth, allow("owner"), wrap(async (req,res)=>{
  const {full_name,email,password,role}=req.body;
  if(!full_name||!email||!password||password.length<12||!["manager","cashier","storekeeper"].includes(role)) return res.status(400).json({error:"Enter a name, email, 12+ character password and valid staff role."});
  const hash=await bcrypt.hash(password,12);
  const r=await query("INSERT INTO staff(full_name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,full_name,email,role,active",[full_name,email.toLowerCase(),hash,role]);
  await audit(req.user,"created","staff",r.rows[0].id,{role});
  res.status(201).json({item:r.rows[0]});
}));

app.use((err,_req,res,_next)=>{
  console.error(err);
  const message=err.code==="23505"?"That record already exists.":err.message||"Unexpected server error.";
  res.status(400).json({error:message});
});
app.listen(PORT,()=>console.log(`Kirathimo API listening on port ${PORT}`));
