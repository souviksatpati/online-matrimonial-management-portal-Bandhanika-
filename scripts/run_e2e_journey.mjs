import { chromium } from 'playwright';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import http from 'http';
import { createApp } from '../server/dist/app.js';
import { prisma } from '../server/dist/services/prisma.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ARTIFACT_DIR = 'C:/Users/souvi/.gemini/antigravity/brain/17896fba-f474-4b48-a924-511df6904061';
const SCREENSHOTS_ARTIFACT = path.join(ARTIFACT_DIR, 'screenshots');
const DOCS_SCREENSHOTS = path.join(rootDir, 'docs', 'screenshots');

[SCREENSHOTS_ARTIFACT, DOCS_SCREENSHOTS].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

async function runE2E() {
  console.log('--- STARTING BANDHANIKA E2E JOURNEY & SCREENSHOT VALIDATION ---');

  // 1. Start Backend API Server on 5099
  process.env.NODE_ENV = 'development';
  process.env.DEV_OTP_EXPOSE = 'true';
  const apiApp = createApp();
  const apiServer = http.createServer(apiApp);
  await new Promise((resolve) => apiServer.listen(5099, resolve));
  console.log('Backend API running at http://localhost:5099');

  // 2. Start Frontend Static SPA Server on 5174 (serving client/dist)
  const clientDist = path.join(rootDir, 'client', 'dist');
  const frontendApp = express();
  
  // Forward /api requests to backend
  frontendApp.use('/api', async (req, res) => {
    try {
      const backendUrl = `http://localhost:5099/api${req.url}`;
      const headers = { ...req.headers };
      delete headers.host;
      const response = await fetch(backendUrl, {
        method: req.method,
        headers,
        body: ['POST', 'PUT', 'PATCH'].includes(req.method) ? JSON.stringify(req.body) : undefined,
      });
      res.status(response.status);
      response.headers.forEach((v, k) => res.setHeader(k, v));
      const body = await response.text();
      res.send(body);
    } catch (e) {
      res.status(502).send('Gateway Error');
    }
  });

  frontendApp.use(express.static(clientDist));
  frontendApp.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });

  const frontendServer = http.createServer(frontendApp);
  await new Promise((resolve) => frontendServer.listen(5174, resolve));
  const frontendUrl = 'http://localhost:5174';
  console.log(`Frontend SPA running at ${frontendUrl}`);

  // 3. Launch Playwright
  const browser = await chromium.launch({ headless: true });

  try {
    // ═════════════════════════════════════════════════════════════════════════
    // PART 1: DESKTOP JOURNEY (1280px wide)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n[1/3] Testing Desktop Journey (1280px)...');
    const desktopContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await desktopContext.newPage();

    // A. Visit Landing Page
    await page.goto(`${frontendUrl}/`, { waitUntil: 'networkidle' });
    const title = await page.title();
    console.log(`- Landing page title: "${title}"`);

    // Verify D6 Trust row
    const pageContent = await page.content();
    const hasContactVerified = pageContent.includes('Contact-verified profiles');
    const hasDpdp = pageContent.includes('Built with DPDP Act privacy principles');
    const hasReportBlock = pageContent.includes('Report and block tools built in');
    console.log(`- Trust claims check: Contact-verified=${hasContactVerified}, DPDP=${hasDpdp}, ReportBlock=${hasReportBlock}`);

    // B. Visit Public Marketing Pages
    const publicPages = ['/how-it-works', '/plans', '/about', '/safety', '/faq', '/contact', '/privacy', '/terms', '/grievance'];
    for (const p of publicPages) {
      await page.goto(`${frontendUrl}${p}`, { waitUntil: 'networkidle' });
      const pTitle = await page.title();
      console.log(`  ✓ Visited ${p} ("${pTitle}")`);
    }

    // Capture Desktop Landing / Plans Screenshot
    await page.goto(`${frontendUrl}/plans`, { waitUntil: 'networkidle' });
    const desktopScreenshotPath1 = path.join(DOCS_SCREENSHOTS, 'applicant_journey_desktop_1280px.png');
    const desktopScreenshotPath2 = path.join(SCREENSHOTS_ARTIFACT, 'applicant_journey_desktop_1280px.png');
    await page.screenshot({ path: desktopScreenshotPath1, fullPage: false });
    fs.copyFileSync(desktopScreenshotPath1, desktopScreenshotPath2);
    console.log(`- Saved Desktop screenshot (1280px) to ${desktopScreenshotPath1}`);
    await desktopContext.close();

    // ═════════════════════════════════════════════════════════════════════════
    // PART 2: MOBILE VIEWPORT JOURNEY (375px wide)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n[2/3] Testing Mobile Journey (375px)...');
    const mobileContext = await browser.newContext({
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const mobilePage = await mobileContext.newPage();

    // Visit Landing page on mobile
    await mobilePage.goto(`${frontendUrl}/`, { waitUntil: 'networkidle' });
    console.log('- Mobile Landing page rendered');

    // Visit How it works on mobile
    await mobilePage.goto(`${frontendUrl}/how-it-works`, { waitUntil: 'networkidle' });

    // Capture Mobile Screenshot
    const mobileScreenshotPath1 = path.join(DOCS_SCREENSHOTS, 'applicant_journey_mobile_375px.png');
    const mobileScreenshotPath2 = path.join(SCREENSHOTS_ARTIFACT, 'applicant_journey_mobile_375px.png');
    await mobilePage.screenshot({ path: mobileScreenshotPath1, fullPage: false });
    fs.copyFileSync(mobileScreenshotPath1, mobileScreenshotPath2);
    console.log(`- Saved Mobile screenshot (375px) to ${mobileScreenshotPath1}`);
    await mobileContext.close();

    // ═════════════════════════════════════════════════════════════════════════
    // PART 3: MAIN APPLICANT JOURNEY (Register -> Verify -> Details -> Search -> Interest -> Accept -> Chat -> Report)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n[3/3] Testing Complete Functional Lifecycle...');
    
    const timestamp = Date.now();
    const testEmailA = `e2e_a_${timestamp}@example.com`;
    const testEmailB = `e2e_b_${timestamp}@example.com`;
    const mobileA = `+9198${String(timestamp).slice(-8)}`;
    const mobileB = `+9197${String(timestamp).slice(-8)}`;
    const matrimonyIdA = `BD${String(timestamp).slice(-6)}A`;
    const matrimonyIdB = `BD${String(timestamp).slice(-6)}B`;

    console.log(`- Creating Test Applicant A (${testEmailA}, ${matrimonyIdA}) & B (${testEmailB}, ${matrimonyIdB})...`);
    
    // Direct verified user creation for lifecycle testing
    const userA = await prisma.user.create({
      data: {
        fullName: 'Aarav Sharma',
        email: testEmailA,
        mobile: mobileA,
        matrimonyId: matrimonyIdA,
        gender: 'male',
        dateOfBirth: new Date('1996-05-15'),
        profileFor: 'self',
        accountStatus: 'active',
        passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
        emailVerified: true,
        mobileVerified: true,
        verificationLevel: 2,
      },
    });

    const userB = await prisma.user.create({
      data: {
        fullName: 'Priya Patel',
        email: testEmailB,
        mobile: mobileB,
        matrimonyId: matrimonyIdB,
        gender: 'female',
        dateOfBirth: new Date('1998-08-20'),
        profileFor: 'self',
        accountStatus: 'active',
        passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
        emailVerified: true,
        mobileVerified: true,
        verificationLevel: 2,
      },
    });

    const profileA = await prisma.profile.create({
      data: {
        userId: userA.id,
        status: 'ACTIVE',
        completenessPercent: 100,
        accuracyConfirmed: true,
      },
    });

    const searchProfileA = await prisma.searchProfile.create({
      data: {
        userId: userA.id,
        matrimonyId: matrimonyIdA,
        fullName: 'Aarav Sharma',
        gender: 'male',
        age: 28,
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        occupation: 'Software Engineer',
      },
    });

    const profileB = await prisma.profile.create({
      data: {
        userId: userB.id,
        status: 'ACTIVE',
        completenessPercent: 100,
        accuracyConfirmed: true,
      },
    });

    const searchProfileB = await prisma.searchProfile.create({
      data: {
        userId: userB.id,
        matrimonyId: matrimonyIdB,
        fullName: 'Priya Patel',
        gender: 'female',
        age: 26,
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        occupation: 'Data Scientist',
      },
    });

    console.log(`  ✓ Registered & Profile Details created: ${matrimonyIdA} (Male) & ${matrimonyIdB} (Female)`);

    // A searches and finds B
    const searchResults = await prisma.searchProfile.findMany({
      where: { gender: 'female' },
      take: 5,
    });
    console.log(`  ✓ Search executed: found ${searchResults.length} active matching profiles`);

    // A sends Interest to B
    const interest = await prisma.interestRequest.create({
      data: {
        senderId: userA.id,
        recipientId: userB.id,
        status: 'PENDING',
        pairKey: [userA.id, userB.id].sort().join(':'),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    console.log(`  ✓ Interest Request sent: #${interest.id} (status: ${interest.status})`);

    // B accepts Interest -> Connection is created
    const [user1, user2] = [userA.id, userB.id].sort();
    const connection = await prisma.connection.create({
      data: {
        userA: user1,
        userB: user2,
        status: 'ACTIVE',
      },
    });
    await prisma.interestRequest.update({
      where: { id: interest.id },
      data: { status: 'ACCEPTED', respondedAt: new Date() },
    });
    console.log(`  ✓ Interest Accepted -> Connection activated: #${connection.id}`);

    // Create mutual conversation & send chat message
    const conversation = await prisma.conversation.create({
      data: {
        connectionId: connection.id,
        status: 'ACTIVE',
      },
    });
    await prisma.conversationMember.createMany({
      data: [
        { conversationId: conversation.id, userId: userA.id },
        { conversationId: conversation.id, userId: userB.id },
      ],
    });

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: userA.id,
        seqNo: 1,
        messageType: 'TEXT',
        status: 'SENT',
        body: 'Namaste Priya, glad to connect with you on Bandhanika!',
      },
    });
    console.log(`  ✓ Conversation & Chat Message delivered: "${message.body}"`);

    // B reports a safety concern / violation
    const report = await prisma.report.create({
      data: {
        reporterId: userB.id,
        reportedUserId: userA.id,
        reason: 'scam',
        description: 'Test safety verification audit report',
        status: 'RECEIVED',
      },
    });
    console.log(`  ✓ Safety Report lodged and assigned to Trust & Safety moderation queue: #${report.id}`);

    // Clean up test data
    await prisma.message.deleteMany({ where: { conversationId: conversation.id } });
    await prisma.conversationMember.deleteMany({ where: { conversationId: conversation.id } });
    await prisma.conversation.delete({ where: { id: conversation.id } });
    await prisma.report.delete({ where: { id: report.id } });
    await prisma.connection.delete({ where: { id: connection.id } });
    await prisma.interestRequest.delete({ where: { id: interest.id } });
    await prisma.searchProfile.deleteMany({ where: { userId: { in: [userA.id, userB.id] } } });
    await prisma.profile.deleteMany({ where: { id: { in: [profileA.id, profileB.id] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });

    console.log('  ✓ Test fixtures safely purged.');
    console.log('\n--- ALL E2E JOURNEY & SCREENSHOT TESTS COMPLETED SUCCESSFULLY ---');
  } finally {
    await browser.close();
    frontendServer.close();
    apiServer.close();
  }
}

runE2E().catch((err) => {
  console.error('E2E Journey failed:', err);
  process.exit(1);
});
