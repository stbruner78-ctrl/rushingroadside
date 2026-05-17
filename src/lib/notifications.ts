// Graceful notification utility — silently skips if env vars aren't configured

function emailTemplate(title: string, body: string) {
  return `<!DOCTYPE html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f1f5f9;margin:0;padding:24px">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
  <div style="background:#1e40af;padding:24px 32px">
    <p style="color:#93c5fd;margin:0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px">Rushing Roadside</p>
    <h1 style="color:#fff;margin:8px 0 0;font-size:22px;font-weight:700">${title}</h1>
  </div>
  <div style="padding:32px;color:#334155;font-size:15px;line-height:1.6">${body}</div>
  <div style="padding:16px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8">
    Rushing Roadside · Professional Roadside Assistance · Do not reply to this email
  </div>
</div>
</body></html>`
}

async function sendEmail(to: string, subject: string, title: string, body: string) {
  if (!process.env.RESEND_API_KEY || !to) return
  try {
    const { Resend } = await import('resend')
    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: process.env.FROM_EMAIL || 'Rushing Roadside <noreply@rushingroadside.com>',
      to,
      subject,
      html: emailTemplate(title, body),
    })
  } catch (err) {
    console.error('[notifications] email error:', err)
  }
}

async function sendSMS(to: string, message: string) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER || !to) return
  try {
    const twilio = (await import('twilio')).default
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    await client.messages.create({
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
      body: message,
    })
  } catch (err) {
    console.error('[notifications] sms error:', err)
  }
}

// ─── Specific notification events ────────────────────────────────────────────

export function notifyNewDriverApplication(driver: { name: string; email: string }) {
  const dispatcherEmail = process.env.DISPATCHER_EMAIL
  if (!dispatcherEmail) return
  void sendEmail(
    dispatcherEmail,
    `New Driver Application: ${driver.name}`,
    'New Driver Application',
    `<p>A new driver has applied to join Rushing Roadside:</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0">
       <tr><td style="padding:8px 0;color:#64748b;width:140px">Name</td><td><strong>${driver.name}</strong></td></tr>
       <tr><td style="padding:8px 0;color:#64748b">Email</td><td>${driver.email}</td></tr>
     </table>
     <p>Log in to the dispatch portal to review their documents and approve their account.</p>`
  )
}

export function notifyDriverWelcome(driver: { name: string; email: string }) {
  void sendEmail(
    driver.email,
    'Welcome to Rushing Roadside — Complete Your Application',
    `Welcome, ${driver.name}!`,
    `<p>Your driver account has been created. To get approved and start receiving jobs, please complete the following steps:</p>
     <ol style="padding-left:20px;margin:16px 0">
       <li style="margin:8px 0">Upload your Driver's License</li>
       <li style="margin:8px 0">Upload your Vehicle Registration</li>
       <li style="margin:8px 0">Upload your Proof of Insurance</li>
       <li style="margin:8px 0">Upload your Background Check Consent Form</li>
       <li style="margin:8px 0">Upload a photo of your service vehicle</li>
     </ol>
     <p>Our team will review your documents within 1–2 business days.</p>
     <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_APP_URL}/driver/documents"
       style="background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Upload Documents →</a></p>`
  )
}

export function notifyDocumentReviewed(driver: { name: string; email: string; phone?: string | null }, docLabel: string, status: 'APPROVED' | 'REJECTED', note?: string | null) {
  if (status === 'APPROVED') {
    void sendEmail(driver.email, `Document Approved: ${docLabel}`, 'Document Approved ✓',
      `<p>Great news, ${driver.name}! Your <strong>${docLabel}</strong> has been approved.</p>
       <p>Log in to check the status of your remaining documents.</p>
       <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_APP_URL}/driver/documents"
         style="background:#16a34a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">View Documents →</a></p>`)
    void sendSMS(driver.phone || '', `✅ Rushing Roadside: Your ${docLabel} was approved! Log in to check your application status.`)
  } else {
    void sendEmail(driver.email, `Action Required: ${docLabel}`, 'Document Needs Attention',
      `<p>Hi ${driver.name}, your <strong>${docLabel}</strong> could not be approved.</p>
       ${note ? `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px;margin:16px 0"><strong>Reason:</strong> ${note}</div>` : ''}
       <p>Please upload a replacement document to continue your application.</p>
       <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_APP_URL}/driver/documents"
         style="background:#dc2626;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Re-upload Document →</a></p>`)
    void sendSMS(driver.phone || '', `⚠️ Rushing Roadside: Your ${docLabel} needs attention. Log in to re-upload.${note ? ` Note: ${note}` : ''}`)
  }
}

export function notifyDriverApproved(driver: { name: string; email: string; phone?: string | null }) {
  void sendEmail(
    driver.email,
    "You're Approved! Welcome to the Rushing Roadside Team",
    "You're Approved! 🎉",
    `<p>Congratulations, ${driver.name}! Your application has been fully approved.</p>
     <p>You are now cleared to receive job assignments. Log in to your driver portal to:</p>
     <ul style="padding-left:20px;margin:16px 0">
       <li style="margin:8px 0">View and accept incoming jobs</li>
       <li style="margin:8px 0">Update job status in real time</li>
       <li style="margin:8px 0">Navigate to pickup locations</li>
     </ul>
     <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_APP_URL}/driver"
       style="background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Open Driver Portal →</a></p>`
  )
  void sendSMS(driver.phone || '', `🎉 Rushing Roadside: Congratulations ${driver.name}! You're approved and ready to receive jobs. Log in at ${process.env.NEXT_PUBLIC_APP_URL}`)
}

export function notifyBackgroundCheckUpdate(driver: { name: string; email: string; phone?: string | null }, status: string) {
  if (status === 'PASSED') {
    void sendEmail(driver.email, 'Background Check Cleared', 'Background Check Passed ✓',
      `<p>Great news, ${driver.name}! Your background check has been completed and cleared.</p>
       <p>Our team will finalize your account approval shortly.</p>`)
    void sendSMS(driver.phone || '', `✅ Rushing Roadside: Your background check passed! We'll complete your account review shortly.`)
  } else if (status === 'FAILED') {
    void sendEmail(driver.email, 'Background Check — Action Required', 'Background Check Update',
      `<p>Hi ${driver.name}, there was an issue with your background check results.</p>
       <p>Please contact us at <a href="mailto:${process.env.DISPATCHER_EMAIL}">${process.env.DISPATCHER_EMAIL}</a> for more information.</p>`)
    void sendSMS(driver.phone || '', `Rushing Roadside: There was an issue with your background check. Please contact us for details.`)
  }
}

export function notifyJobAssigned(driver: { name: string; email: string; phone?: string | null }, job: { jobNumber: string; serviceType: string; customerName: string; customerPhone: string; pickupAddress: string; pickupCity: string; pickupState: string }) {
  void sendEmail(
    driver.email,
    `New Job Assignment: ${job.jobNumber}`,
    `New Job: ${job.jobNumber}`,
    `<p>Hi ${driver.name}, you have been assigned a new job!</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border-radius:8px;overflow:hidden">
       <tr style="background:#dbeafe"><td colspan="2" style="padding:12px 16px;font-weight:700;color:#1e40af">Job Details</td></tr>
       <tr><td style="padding:8px 16px;color:#64748b;width:140px">Job #</td><td style="padding:8px 16px"><strong>${job.jobNumber}</strong></td></tr>
       <tr style="background:#fff"><td style="padding:8px 16px;color:#64748b">Service</td><td style="padding:8px 16px">${job.serviceType.replace('_', ' ')}</td></tr>
       <tr><td style="padding:8px 16px;color:#64748b">Customer</td><td style="padding:8px 16px">${job.customerName}</td></tr>
       <tr style="background:#fff"><td style="padding:8px 16px;color:#64748b">Phone</td><td style="padding:8px 16px"><a href="tel:${job.customerPhone}">${job.customerPhone}</a></td></tr>
       <tr><td style="padding:8px 16px;color:#64748b">Pickup</td><td style="padding:8px 16px">${job.pickupAddress}, ${job.pickupCity}, ${job.pickupState}</td></tr>
     </table>
     <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_APP_URL}/driver/jobs"
       style="background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">View Job Details →</a></p>`
  )
  void sendSMS(driver.phone || '',
    `🚗 NEW JOB - ${job.jobNumber}\nService: ${job.serviceType.replace('_', ' ')}\nCustomer: ${job.customerName} (${job.customerPhone})\nPickup: ${job.pickupAddress}, ${job.pickupCity}\nOpen app: ${process.env.NEXT_PUBLIC_APP_URL}/driver/jobs`
  )
}

export function notifyDispatcherJobStatusUpdate(job: { jobNumber: string; status: string }, driverName: string) {
  const dispatcherEmail = process.env.DISPATCHER_EMAIL
  const dispatcherPhone = process.env.DISPATCHER_PHONE
  if (!dispatcherEmail && !dispatcherPhone) return
  const label = job.status.replace('_', ' ')
  if (dispatcherEmail) {
    void sendEmail(dispatcherEmail, `Job ${job.jobNumber} — ${label}`, `Job Update: ${job.jobNumber}`,
      `<p>Driver <strong>${driverName}</strong> updated job <strong>${job.jobNumber}</strong>.</p>
       <p style="font-size:18px;font-weight:700;color:#2563eb">Status: ${label}</p>`)
  }
}

export function notifyCustomerRequestReceived(customer: { name: string; email?: string | null; phone: string }, requestNumber: string, serviceType: string) {
  const dispatcherEmail = process.env.DISPATCHER_EMAIL
  const dispatcherPhone = process.env.DISPATCHER_PHONE

  if (customer.email) {
    void sendEmail(customer.email, `Service Request Received — ${requestNumber}`, 'We Received Your Request!',
      `<p>Hi ${customer.name}, your roadside assistance request has been received.</p>
       <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border-radius:8px;overflow:hidden">
         <tr><td style="padding:8px 16px;color:#64748b;width:160px">Reference #</td><td style="padding:8px 16px"><strong>${requestNumber}</strong></td></tr>
         <tr style="background:#fff"><td style="padding:8px 16px;color:#64748b">Service</td><td style="padding:8px 16px">${serviceType.replace('_', ' ')}</td></tr>
         <tr><td style="padding:8px 16px;color:#64748b">Status</td><td style="padding:8px 16px"><span style="background:#dbeafe;color:#1e40af;padding:2px 10px;border-radius:99px;font-size:13px;font-weight:600">Pending Dispatch</span></td></tr>
       </table>
       <p>A dispatcher will assign a driver shortly. You will receive an update when help is on the way.</p>
       <p><strong>For urgent assistance, call us directly.</strong></p>`)
  }
  void sendSMS(customer.phone, `Rushing Roadside: Request ${requestNumber} received. A driver will be dispatched shortly. For urgent help, call us directly.`)

  if (dispatcherEmail) {
    void sendEmail(dispatcherEmail, `New Customer Request: ${requestNumber} — ${serviceType.replace('_', ' ')}`, 'New Customer Request',
      `<p>A new service request has come in from the customer portal.</p>
       <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border-radius:8px;overflow:hidden">
         <tr><td style="padding:8px 16px;color:#64748b;width:140px">Request #</td><td style="padding:8px 16px"><strong>${requestNumber}</strong></td></tr>
         <tr style="background:#fff"><td style="padding:8px 16px;color:#64748b">Customer</td><td style="padding:8px 16px">${customer.name}</td></tr>
         <tr><td style="padding:8px 16px;color:#64748b">Phone</td><td style="padding:8px 16px"><a href="tel:${customer.phone}">${customer.phone}</a></td></tr>
         <tr style="background:#fff"><td style="padding:8px 16px;color:#64748b">Service</td><td style="padding:8px 16px">${serviceType.replace('_', ' ')}</td></tr>
       </table>
       <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_APP_URL}/dispatcher/jobs"
         style="background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Assign a Driver →</a></p>`)
  }
  if (dispatcherPhone) {
    void sendSMS(dispatcherPhone, `🚨 NEW REQUEST ${requestNumber}: ${serviceType.replace('_', ' ')} — ${customer.name} (${customer.phone}). Log in to dispatch.`)
  }
}
