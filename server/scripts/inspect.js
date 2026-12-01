async function inspect() {
  const adminLogin = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: "9847333001", password: "password123" })
  }).then(r => r.json());
  const workerToken = adminLogin.token;
  const wd = await fetch("http://localhost:5000/api/worker/dashboard", {
    headers: { Authorization: "Bearer " + workerToken }
  }).then(r => r.json());
  console.log("Worker loanEligibility:", JSON.stringify(wd.dashboard?.loanEligibility));

  const cbLogin = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: "9847222333", password: "password123" })
  }).then(r => r.json());
  const cbd = await fetch("http://localhost:5000/api/contractor/dashboard", {
    headers: { Authorization: "Bearer " + cbLogin.token }
  }).then(r => r.json());
  console.log("Contractor B escrowHealth:", JSON.stringify(cbd.dashboard?.escrowHealth));

  const caLogin = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: "9847111222", password: "password123" })
  }).then(r => r.json());
  const cap = await fetch("http://localhost:5000/api/contractor/payouts", {
    headers: { Authorization: "Bearer " + caLogin.token }
  }).then(r => r.json());
  console.log("Batches:", JSON.stringify(cap.batches?.map(b => ({ id: b.id, batchNumber: b.batchNumber }))));
  const batchId = cap.batches[0]?.id;
  const neftRes = await fetch("http://localhost:5000/api/contractor/payouts/" + batchId + "/export-neft", {
    headers: { Authorization: "Bearer " + caLogin.token }
  });
  console.log("NEFT Res status:", neftRes.status, await neftRes.text());
}
inspect();
