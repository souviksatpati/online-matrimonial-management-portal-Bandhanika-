import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../services/prisma.js';
import { adminAuthService } from '../modules/admin/admin.auth.service.js';
import { ADMIN_ROLES, ROLE_PERMISSIONS, AdminRoleName } from '../modules/admin/admin.roles.js';

async function seedAdminRolesAndSuperAdmin() {
  await prisma.$connect();
  console.log('Seeding Admin Roles and Permissions...');

  // 1. Upsert all 5 admin roles
  for (const roleKey of Object.values(ADMIN_ROLES)) {
    const roleName = roleKey as AdminRoleName;
    const permissions = ROLE_PERMISSIONS[roleName] || [];

    const role = await prisma.adminRole.upsert({
      where: { name: roleName },
      create: {
        name: roleName,
        description: `Bandhanika ${roleName.replace(/_/g, ' ').toUpperCase()}`,
      },
      update: {},
    });

    for (const permCode of permissions) {
      await prisma.adminPermission.upsert({
        where: {
          roleId_permissionCode: {
            roleId: role.id,
            permissionCode: permCode,
          },
        },
        create: {
          roleId: role.id,
          permissionCode: permCode,
        },
        update: {},
      });
    }
    console.log(`✓ Role '${roleName}' configured with ${permissions.length} permissions`);
  }

  // 2. Create Development Super Admin
  const email = (process.env.ADMIN_SEED_EMAIL || 'admin@bandhanika.com').toLowerCase().trim();
  const password = process.env.ADMIN_SEED_PASSWORD || 'Bandhanika@Admin2026!';
  const fullName = process.env.ADMIN_SEED_NAME || 'Super Administrator';

  const superRole = await prisma.adminRole.findUnique({
    where: { name: ADMIN_ROLES.SUPER_ADMIN },
  });

  if (!superRole) {
    throw new Error('Super admin role was not created properly.');
  }

  const passwordHash = await adminAuthService.hashPassword(password);

  const admin = await prisma.adminUser.upsert({
    where: { email },
    create: {
      email,
      fullName,
      passwordHash,
      roleId: superRole.id,
      isActive: true,
      totpEnabled: false, // Default false in dev for easy access
    },
    update: {
      passwordHash,
      isActive: true,
      roleId: superRole.id,
    },
  });

  console.log(`\n✓ Super Admin created / updated:`);
  console.log(`  ID:       ${admin.id}`);
  console.log(`  Email:    ${admin.email}`);
  console.log(`  Password: [HIDDEN] (Set via ADMIN_SEED_PASSWORD or default development password)`);
  console.log(`  Role:     ${superRole.name}\n`);

  // 3. Seed Demo Super Admin if DEMO_ADMIN_PASSWORD is configured
  const demoAdminPassword = process.env.DEMO_ADMIN_PASSWORD;
  if (demoAdminPassword) {
    const demoHash = await adminAuthService.hashPassword(demoAdminPassword);
    await prisma.adminUser.upsert({
      where: { email: 'demo.admin@bandhanika.com' },
      create: {
        email: 'demo.admin@bandhanika.com',
        fullName: 'Demo Super Admin',
        passwordHash: demoHash,
        roleId: superRole.id,
        isActive: true,
        totpEnabled: false,
      },
      update: {
        passwordHash: demoHash,
        isActive: true,
        roleId: superRole.id,
      },
    });
    console.log('✓ Demo Super Admin (demo.admin@bandhanika.com) created / updated.');
  }
}

seedAdminRolesAndSuperAdmin()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Admin seeding failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
