import React from 'react';
import { ProfileDraft } from '../types.js';
import { COUNTRIES, RESIDENCE_TYPES, INDIAN_LOCATIONS } from '../../../data/reference/locations.js';
import { MapPin, ShieldCheck } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  errors: Record<string, string>;
}

export const Step4Address: React.FC<Props> = ({ draft, updateField, errors }) => {
  const isIndia = draft.country === 'India';

  // Available states for selected country
  const statesList = isIndia ? Object.keys(INDIAN_LOCATIONS['India'] || {}) : [];

  // Available districts for selected state
  const districtsMap = isIndia && draft.state ? INDIAN_LOCATIONS['India'][draft.state] || {} : {};
  const districtsList = Object.keys(districtsMap);

  // Available cities/localities for selected district
  const citiesList = isIndia && draft.state && draft.district ? districtsMap[draft.district] || [] : [];

  const handleCountryChange = (country: string) => {
    updateField('country', country);
    if (country === 'India') {
      updateField('state', 'West Bengal');
      updateField('district', 'Kolkata');
      updateField('city', 'Kolkata Central');
    } else {
      updateField('state', '');
      updateField('district', '');
      updateField('city', '');
    }
  };

  const handleStateChange = (state: string) => {
    updateField('state', state);
    const newDistricts = Object.keys(INDIAN_LOCATIONS['India'][state] || {});
    if (newDistricts.length > 0) {
      updateField('district', newDistricts[0]);
      const newCities = INDIAN_LOCATIONS['India'][state][newDistricts[0]] || [];
      updateField('city', newCities[0] || '');
    } else {
      updateField('district', '');
      updateField('city', '');
    }
  };

  const handleDistrictChange = (district: string) => {
    updateField('district', district);
    const newCities = (INDIAN_LOCATIONS['India'][draft.state] || {})[district] || [];
    updateField('city', newCities[0] || '');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
        <MapPin className="w-5 h-5 text-rose-600" />
        <h3 className="text-base font-bold text-slate-900">Current Residence &amp; Location</h3>
      </div>

      {/* DPDP Location Privacy Box */}
      <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
        <div>
          <p className="font-bold">Strict Privacy Protection:</p>
          <p className="text-emerald-800 text-[11px] leading-relaxed">
            Only a broad general location (such as <span className="font-semibold">{draft.city || 'Kolkata'}, {draft.state || 'West Bengal'}</span>)
            will ever be visible to other matrimonial members. Your exact house number, street address, or PIN code remain 100% confidential.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Country */}
        <div>
          <label htmlFor="country" className="block text-xs font-semibold text-slate-700 mb-1">
            Country <span className="text-rose-500">*</span>
          </label>
          <select
            id="country"
            value={draft.country}
            onChange={(e) => handleCountryChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors['country'] && <p className="text-xs text-rose-600 mt-1">{errors['country']}</p>}
        </div>

        {/* State / Province */}
        <div>
          <label htmlFor="state" className="block text-xs font-semibold text-slate-700 mb-1">
            State / Union Territory <span className="text-rose-500">*</span>
          </label>
          {isIndia && statesList.length > 0 ? (
            <select
              id="state"
              value={draft.state}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">Select state...</option>
              {statesList.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              id="state"
              placeholder="e.g. California, Ontario, etc."
              value={draft.state}
              onChange={(e) => updateField('state', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
          )}
          {errors['state'] && <p className="text-xs text-rose-600 mt-1">{errors['state']}</p>}
        </div>

        {/* District */}
        <div>
          <label htmlFor="district" className="block text-xs font-semibold text-slate-700 mb-1">
            District <span className="text-rose-500">*</span>
          </label>
          {isIndia && districtsList.length > 0 ? (
            <select
              id="district"
              value={draft.district}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">Select district...</option>
              {districtsList.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              id="district"
              placeholder="e.g. Kolkata, Howrah, etc."
              value={draft.district}
              onChange={(e) => updateField('district', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
          )}
          {errors['district'] && <p className="text-xs text-rose-600 mt-1">{errors['district']}</p>}
        </div>

        {/* City / Area / Town */}
        <div>
          <label htmlFor="city" className="block text-xs font-semibold text-slate-700 mb-1">
            City / Town <span className="text-rose-500">*</span>
          </label>
          {isIndia && citiesList.length > 0 ? (
            <div className="space-y-1">
              <select
                id="city"
                value={draft.city}
                onChange={(e) => updateField('city', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">Select city / town...</option>
                {citiesList.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
                <option value="other_town">Other town in district</option>
              </select>
            </div>
          ) : (
            <input
              type="text"
              id="city"
              placeholder="e.g. Salt Lake, Barasat, etc."
              value={draft.city}
              onChange={(e) => updateField('city', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
          )}
          {errors['city'] && <p className="text-xs text-rose-600 mt-1">{errors['city']}</p>}
        </div>

        {/* Locality / Neighborhood (Optional) */}
        <div>
          <label htmlFor="areaLocality" className="block text-xs font-semibold text-slate-700 mb-1">
            Locality / Neighborhood (Optional)
          </label>
          <input
            type="text"
            id="areaLocality"
            placeholder="e.g. Sector V / Block AA"
            value={draft.areaLocality || ''}
            onChange={(e) => updateField('areaLocality', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          />
        </div>

        {/* PIN Code */}
        <div>
          <label htmlFor="pinCode" className="block text-xs font-semibold text-slate-700 mb-1">
            PIN Code (Kept Confidential)
          </label>
          <input
            type="text"
            id="pinCode"
            maxLength={6}
            placeholder="e.g. 700091"
            value={draft.pinCode || ''}
            onChange={(e) => updateField('pinCode', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-mono"
          />
        </div>

        {/* Residence Type */}
        <div className="sm:col-span-2">
          <label htmlFor="residenceType" className="block text-xs font-semibold text-slate-700 mb-1">
            Residence Type <span className="text-rose-500">*</span>
          </label>
          <select
            id="residenceType"
            value={draft.residenceType}
            onChange={(e) => updateField('residenceType', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {RESIDENCE_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {rt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
