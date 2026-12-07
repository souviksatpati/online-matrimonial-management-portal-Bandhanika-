import { Router, Request, Response } from 'express';
import { REFERENCE_DATA, COUNTRIES, INDIAN_LOCATIONS } from './reference.data.js';

export const referenceRouter = Router();

referenceRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=3600');
  next();
});

/**
 * GET /api/reference-data
 * Optional ?category=religions|motherTongues|educationLevels|occupationSectors|employmentTypes|incomeRanges|residenceTypes
 */
referenceRouter.get('/reference-data', (req: Request, res: Response) => {
  const category = req.query.category as string | undefined;
  if (category && category in REFERENCE_DATA) {
    res.json({
      success: true,
      data: { [category]: REFERENCE_DATA[category as keyof typeof REFERENCE_DATA] },
    });
    return;
  }

  res.json({
    success: true,
    data: {
      ...REFERENCE_DATA,
      countries: COUNTRIES,
      states: Object.keys(INDIAN_LOCATIONS),
    },
  });
});

/**
 * GET /api/locations
 * Dependent Country > State > District > City lookup
 */
referenceRouter.get('/locations', (req: Request, res: Response) => {
  const country = (req.query.country as string) || '';
  const state = (req.query.state as string) || '';
  const district = (req.query.district as string) || '';

  if (!country) {
    res.json({ success: true, data: { countries: COUNTRIES } });
    return;
  }

  if (country !== 'India') {
    res.json({ success: true, data: { states: [], districts: [], cities: [] } });
    return;
  }

  if (!state) {
    res.json({ success: true, data: { states: Object.keys(INDIAN_LOCATIONS) } });
    return;
  }

  const stateObj = INDIAN_LOCATIONS[state];
  if (!stateObj) {
    res.json({ success: true, data: { districts: [], cities: [] } });
    return;
  }

  if (!district) {
    res.json({ success: true, data: { districts: Object.keys(stateObj) } });
    return;
  }

  const cities = stateObj[district] || [];
  res.json({ success: true, data: { cities } });
});
