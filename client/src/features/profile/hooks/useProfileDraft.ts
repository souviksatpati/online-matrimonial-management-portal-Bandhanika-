import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext.js';
import { ProfileDraft, ProfilePhoto } from '../types.js';
import { profileService, createDefaultDraft, calculateCompleteness } from '../profileService.js';
import {
  Step1PersonalSchema,
  Step2EducationCareerSchema,
  Step3FamilySchema,
  Step4AddressSchema,
  Step5PreferencesSchema,
  Step6PhotosSchema,
  Step7ReviewSchema,
} from '../schemas.js';

export function useProfileDraft() {
  const { user } = useAuth();
  const userId = user?.id || 'anonymous_applicant';

  const [draft, setDraft] = useState<ProfileDraft>(() =>
    createDefaultDraft(userId, {
      matrimonyId: user?.matrimonyId,
      fullName: user?.fullName,
      gender: user?.gender,
      dateOfBirth: user?.dateOfBirth,
      email: user?.email,
      mobile: user?.mobile,
      profileFor: user?.profileFor,
    })
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const findFirstIncompleteStep = (d: ProfileDraft): number => {
    if (!d.gender || !d.dateOfBirth || !d.maritalStatus || !d.heightCm || !d.religion || !d.motherTongue) return 1;
    if (!d.educationList?.length || !d.educationList[0]?.highestEducation || !d.careerList?.length || !d.careerList[0]?.occupation) return 2;
    if (!d.state || !d.city) return 4;
    if (!d.photos?.length) return 6;
    if (!d.accuracyConfirmed) return 7;
    return d.currentStep || 1;
  };

  // 1. Load initial draft on mount or when user changes
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const saved = await profileService.getProfile(userId);
        if (active) {
          if (saved) {
            const merged: ProfileDraft = {
              ...saved,
              matrimonyId: user?.matrimonyId || saved.matrimonyId,
              fullName: user?.fullName || saved.fullName,
              gender: user?.gender || saved.gender,
              dateOfBirth: user?.dateOfBirth || saved.dateOfBirth,
              email: user?.email || saved.email,
              mobile: user?.mobile || saved.mobile,
              profileFor: user?.profileFor || saved.profileFor,
            };
            const isPub = ['published_preview', 'ACTIVE', 'PENDING_APPROVAL', 'APPROVED'].includes(
              merged.profileStatus
            );
            if (!isPub) {
              merged.currentStep = findFirstIncompleteStep(merged);
            }
            // Keep fresh registration facts synced from auth session
            setDraft(merged);
            if (saved.lastSavedAt) {
              setLastSaved(new Date(saved.lastSavedAt));
            }
          } else {
            const fresh = createDefaultDraft(userId, {
              matrimonyId: user?.matrimonyId,
              fullName: user?.fullName,
              gender: user?.gender,
              dateOfBirth: user?.dateOfBirth,
              email: user?.email,
              mobile: user?.mobile,
              profileFor: user?.profileFor,
            });
            setDraft(fresh);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [userId, user]);

  // Helper to extract server Zod/field errors
  const applyServerErrors = useCallback((err: any) => {
    const details = err?.response?.data?.error?.details;
    if (Array.isArray(details) && details.length > 0) {
      const fieldErrors: Record<string, string> = {};
      details.forEach((d: { field?: string; message?: string }) => {
        const key = d.field || 'general';
        if (!fieldErrors[key] && d.message) {
          fieldErrors[key] = d.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }
    const msg = err?.response?.data?.error?.message || 'Could not save your changes. Please try again.';
    setSaveError(msg);
    setErrors((prev) => ({ ...prev, general: msg }));
  }, []);

  // 2. Debounced Autosave (~1 second) on Draft Changes
  const triggerAutosave = useCallback(
    (updatedDraft: ProfileDraft) => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = setTimeout(async () => {
        try {
          setSaving(true);
          setSaveError(null);
          const saved = await profileService.saveDraft(userId, updatedDraft);
          setLastSaved(new Date());
          setDraft((prev) => ({
            ...prev,
            completenessPercent: saved.completenessPercent,
            profileStatus: saved.profileStatus,
            lastSavedAt: saved.lastSavedAt,
          }));
          window.dispatchEvent(
            new CustomEvent('bandhanika:profile-updated', {
              detail: { profileStatus: saved.profileStatus, completenessPercent: saved.completenessPercent },
            })
          );
        } catch (err: any) {
          applyServerErrors(err);
        } finally {
          setSaving(false);
        }
      }, 1000);
    },
    [userId, applyServerErrors]
  );

  // 3. Update field helper
  const updateField = useCallback(
    <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => {
      setDraft((prev) => {
        const next = { ...prev, [field]: value };
        next.completenessPercent = calculateCompleteness(next);
        triggerAutosave(next);
        return next;
      });
      // Clear field-level error on edit
      setErrors((prev) => {
        if (!prev[field as string]) return prev;
        const copy = { ...prev };
        delete copy[field as string];
        return copy;
      });
    },
    [triggerAutosave]
  );

  // 4. Update multiple fields
  const updateFields = useCallback(
    (partial: Partial<ProfileDraft>) => {
      setDraft((prev) => {
        const next = { ...prev, ...partial };
        next.completenessPercent = calculateCompleteness(next);
        triggerAutosave(next);
        return next;
      });
    },
    [triggerAutosave]
  );

  // 5. Validate current step
  const validateStep = useCallback(
    (stepNumber: number): boolean => {
      setErrors({});
      try {
        switch (stepNumber) {
          case 1:
            Step1PersonalSchema.parse(draft);
            break;
          case 2:
            Step2EducationCareerSchema.parse(draft);
            break;
          case 3:
            Step3FamilySchema.parse(draft);
            break;
          case 4:
            Step4AddressSchema.parse(draft);
            break;
          case 5:
            Step5PreferencesSchema.parse(draft);
            break;
          case 6:
            Step6PhotosSchema.parse(draft);
            break;
          case 7:
            Step7ReviewSchema.parse(draft);
            break;
        }

        setCompletedSteps((prev) => (prev.includes(stepNumber) ? prev : [...prev, stepNumber]));
        return true;
      } catch (err: any) {
        if (err?.errors) {
          const fieldErrors: Record<string, string> = {};
          err.errors.forEach((e: any) => {
            const key = e.path.join('.') || 'general';
            if (!fieldErrors[key]) {
              fieldErrors[key] = e.message;
            }
          });
          setErrors(fieldErrors);
        }
        return false;
      }
    },
    [draft]
  );

  // 6. Navigation
  const goToStep = useCallback(
    (step: number) => {
      if (step < 1 || step > 7) return;
      setDraft((prev) => {
        const next = { ...prev, currentStep: step };
        triggerAutosave(next);
        return next;
      });
      window.scrollTo({ top: 380, behavior: 'smooth' });
    },
    [triggerAutosave]
  );

  const nextStep = useCallback(async () => {
    const isValid = validateStep(draft.currentStep);
    if (!isValid || draft.currentStep >= 7) return;

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    const nextStepNum = draft.currentStep + 1;
    const updatedDraft = { ...draft, currentStep: nextStepNum };
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await profileService.saveDraft(userId, updatedDraft);
      setLastSaved(new Date());
      setDraft((prev) => ({
        ...prev,
        currentStep: nextStepNum,
        completenessPercent: saved.completenessPercent,
        profileStatus: saved.profileStatus,
        lastSavedAt: saved.lastSavedAt,
      }));
      window.dispatchEvent(
        new CustomEvent('bandhanika:profile-updated', {
          detail: { profileStatus: saved.profileStatus, completenessPercent: saved.completenessPercent },
        })
      );
    } catch (err: any) {
      applyServerErrors(err);
    } finally {
      setSaving(false);
    }
  }, [draft, userId, validateStep, applyServerErrors]);

  const prevStep = useCallback(() => {
    if (draft.currentStep > 1) {
      goToStep(draft.currentStep - 1);
    }
  }, [draft.currentStep, goToStep]);

  // 7. Manual Save Draft
  const saveNow = useCallback(async () => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    try {
      setSaving(true);
      setSaveError(null);
      const saved = await profileService.saveDraft(userId, draft);
      setLastSaved(new Date());
      setDraft((prev) => ({
        ...prev,
        completenessPercent: saved.completenessPercent,
        profileStatus: saved.profileStatus,
        lastSavedAt: saved.lastSavedAt,
      }));
      window.dispatchEvent(
        new CustomEvent('bandhanika:profile-updated', {
          detail: { profileStatus: saved.profileStatus, completenessPercent: saved.completenessPercent },
        })
      );
    } catch (err: any) {
      applyServerErrors(err);
    } finally {
      setSaving(false);
    }
  }, [userId, draft, applyServerErrors]);

  // 8. Publish Profile
  const publishProfile = useCallback(async () => {
    const isValid = validateStep(7);
    if (!isValid) return false;

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    setSaving(true);
    setErrors({});
    try {
      await profileService.saveDraft(userId, draft);
      setLastSaved(new Date());
      const res = await profileService.publish(userId);
      const nextStatus = (res.status as ProfileDraft['profileStatus']) || 'ACTIVE';
      setDraft((prev) => ({
        ...prev,
        profileStatus: nextStatus,
        accuracyConfirmed: true,
      }));
      window.dispatchEvent(
        new CustomEvent('bandhanika:profile-updated', {
          detail: { profileStatus: nextStatus },
        })
      );
      return res.success;
    } catch (err: any) {
      applyServerErrors(err);
      return false;
    } finally {
      setSaving(false);
    }
  }, [userId, draft, validateStep, applyServerErrors]);

  // 9. Photos Management (connected to Step 3 backend API)
  const addPhoto = useCallback(
    async (photo: ProfilePhoto) => {
      const updatedPhotos = [...draft.photos, photo];
      if (updatedPhotos.length === 1) {
        updatedPhotos[0].isMain = true;
      }
      updateField('photos', updatedPhotos);
    },
    [draft.photos, updateField]
  );

  const uploadPhotoFile = useCallback(
    async (
      file: File | Blob,
      options: { rightsConfirmed: boolean; visibility: 'everyone' | 'connections' | 'private'; isBlurred: boolean },
      onProgress?: (pct: number) => void
    ): Promise<ProfilePhoto> => {
      if (!profileService.uploadPhotoFile) {
        throw new Error('Photo upload is not configured.');
      }
      const uploaded = await profileService.uploadPhotoFile(userId, file, options, onProgress);
      setDraft((prev) => {
        const nextPhotos = [...prev.photos, uploaded];
        const next = { ...prev, photos: nextPhotos };
        next.completenessPercent = calculateCompleteness(next);
        return next;
      });
      return uploaded;
    },
    [userId]
  );

  const updatePhotoMeta = useCallback(
    async (
      photoId: string,
      partial: { visibility?: 'everyone' | 'connections' | 'private'; isBlurred?: boolean; isMain?: boolean }
    ) => {
      if (profileService.updatePhoto) {
        const updated = await profileService.updatePhoto(userId, photoId, partial);
        setDraft((prev) => ({
          ...prev,
          photos: prev.photos.map((p) => {
            if (p.id === photoId) return updated;
            if (partial.isMain) return { ...p, isMain: false };
            return p;
          }),
        }));
      } else {
        setDraft((prev) => ({
          ...prev,
          photos: prev.photos.map((p) => (p.id === photoId ? { ...p, ...partial } : p)),
        }));
      }
    },
    [userId]
  );

  const reorderPhotosList = useCallback(
    async (reordered: ProfilePhoto[]) => {
      setDraft((prev) => ({ ...prev, photos: reordered }));
      if (profileService.reorderPhotos) {
        try {
          const synced = await profileService.reorderPhotos(
            userId,
            reordered.map((p) => p.id)
          );
          if (synced.length > 0) {
            setDraft((prev) => ({ ...prev, photos: synced }));
          }
        } catch (err) {
          applyServerErrors(err);
        }
      }
    },
    [userId, applyServerErrors]
  );

  const removePhoto = useCallback(
    async (photoId: string) => {
      await profileService.deletePhoto(userId, photoId);
      setDraft((prev) => {
        const updatedPhotos = prev.photos.filter((p) => p.id !== photoId);
        if (updatedPhotos.length > 0 && !updatedPhotos.some((p) => p.isMain)) {
          updatedPhotos[0] = { ...updatedPhotos[0], isMain: true };
        }
        const next = { ...prev, photos: updatedPhotos };
        next.completenessPercent = calculateCompleteness(next);
        return next;
      });
    },
    [userId]
  );

  const setMainPhoto = useCallback(
    async (photoId: string) => {
      await updatePhotoMeta(photoId, { isMain: true });
    },
    [updatePhotoMeta]
  );

  return {
    draft,
    loading,
    saving,
    lastSaved,
    saveError,
    errors,
    completedSteps,
    updateField,
    updateFields,
    validateStep,
    goToStep,
    nextStep,
    prevStep,
    saveNow,
    publishProfile,
    addPhoto,
    uploadPhotoFile,
    updatePhotoMeta,
    reorderPhotosList,
    removePhoto,
    setMainPhoto,
  };
}
