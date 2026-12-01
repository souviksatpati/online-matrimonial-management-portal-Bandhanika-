import React, { useState, useRef } from 'react';
import { ProfileDraft, ProfilePhoto } from '../types.js';
import { Camera, Upload, Trash2, Star, Eye, EyeOff, ShieldCheck, AlertCircle, ArrowLeft, ArrowRight, Lock } from 'lucide-react';

interface Props {
  draft: ProfileDraft;
  updateField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
  addPhoto: (photo: ProfilePhoto) => void;
  uploadPhotoFile?: (
    file: File | Blob,
    options: { rightsConfirmed: boolean; visibility: 'everyone' | 'connections' | 'private'; isBlurred: boolean },
    onProgress?: (pct: number) => void
  ) => Promise<ProfilePhoto>;
  updatePhotoMeta?: (
    photoId: string,
    partial: { visibility?: 'everyone' | 'connections' | 'private'; isBlurred?: boolean; isMain?: boolean }
  ) => Promise<void>;
  reorderPhotosList?: (reordered: ProfilePhoto[]) => Promise<void>;
  removePhoto: (photoId: string) => void | Promise<void>;
  setMainPhoto: (photoId: string) => void | Promise<void>;
  errors: Record<string, string>;
}

export const Step6Photos: React.FC<Props> = ({
  draft,
  updateField,
  addPhoto,
  uploadPhotoFile,
  updatePhotoMeta,
  reorderPhotosList,
  removePhoto,
  setMainPhoto,
  errors,
}) => {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * EXIF and GPS Stripping using HTML Canvas
   * Re-draws the image onto an HTML5 canvas to guarantee zero location or camera EXIF leakage.
   */
  const processAndStripExif = (file: File): Promise<{ dataUrl: string; width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      // 1. Validate MIME
      const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        return reject(new Error('Please upload JPEG, PNG, or WebP images only.'));
      }

      // 2. Validate Size (max 5 MB)
      if (file.size > 5 * 1024 * 1024) {
        return reject(new Error('Image file size must be under 5 MB.'));
      }

      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        // 3. Validate minimum 400x400px
        if (img.naturalWidth < 400 || img.naturalHeight < 400) {
          return reject(new Error('Photo must be at least 400 × 400 pixels for clear visibility.'));
        }

        // 4. Strip EXIF by redrawing to canvas
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Could not process image on canvas.'));
        }

        ctx.drawImage(img, 0, 0);
        // Export clean image dataUrl (metadata stripped)
        const cleanDataUrl = canvas.toDataURL('image/jpeg', 0.90);
        resolve({
          dataUrl: cleanDataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to load image file.'));
      };

      img.src = objectUrl;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!draft.photosConsent) {
      setUploadError('You must check the consent box confirming you own these photos before uploading.');
      return;
    }

    if (draft.photos.length + files.length > 6) {
      setUploadError('You can upload up to 6 photos in total.');
      return;
    }

    setProcessing(true);
    setUploadProgress(0);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const clean = await processAndStripExif(file);

        if (uploadPhotoFile) {
          await uploadPhotoFile(
            file,
            {
              rightsConfirmed: draft.photosConsent,
              visibility: 'everyone',
              isBlurred: false,
            },
            (pct) => setUploadProgress(pct)
          );
        } else {
          const photo: ProfilePhoto = {
            id: `photo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            dataUrl: clean.dataUrl,
            isMain: draft.photos.length === 0 && i === 0,
            visibility: 'everyone',
            isBlurred: false,
            fileSizeBytes: file.size,
            uploadedAt: new Date().toISOString(),
          };
          addPhoto(photo);
        }
      }
    } catch (err: any) {
      const serverMsg = err?.response?.data?.error?.message;
      setUploadError(serverMsg || err.message || 'Error uploading photo');
    } finally {
      setProcessing(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Move photo left/right in array
  const movePhoto = async (index: number, direction: 'left' | 'right') => {
    const newPhotos = [...draft.photos];
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newPhotos.length) return;

    const temp = newPhotos[index];
    newPhotos[index] = newPhotos[targetIdx];
    newPhotos[targetIdx] = temp;
    if (reorderPhotosList) {
      await reorderPhotosList(newPhotos);
    } else {
      updateField('photos', newPhotos);
    }
  };

  const updatePhotoProps = async (photoId: string, partial: Partial<ProfilePhoto>) => {
    if (updatePhotoMeta) {
      await updatePhotoMeta(photoId, {
        visibility: partial.visibility,
        isBlurred: partial.isBlurred,
        isMain: partial.isMain,
      });
    } else {
      const updated = draft.photos.map((p) => (p.id === photoId ? { ...p, ...partial } : p));
      updateField('photos', updated);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
        <Camera className="w-5 h-5 text-rose-600" />
        <h3 className="text-base font-bold text-slate-900">Profile Photos &amp; Privacy</h3>
      </div>

      {/* Notice Banner */}
      <div className="p-3.5 bg-rose-50/80 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
        <div className="flex items-center gap-2 font-bold">
          <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
          <span>Automatic Privacy &amp; EXIF Stripping:</span>
        </div>
        <p className="text-slate-600 text-[11px] leading-relaxed">
          All uploaded photos are validated, stripped of EXIF/GPS metadata, converted to WebP, and stored in private storage
          behind short-lived authorized links.
        </p>
      </div>

      {/* Mandatory Consent Checkbox */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.photosConsent}
            onChange={(e) => updateField('photosConsent', e.target.checked)}
            className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-4 w-4 shrink-0"
          />
          <span className="text-xs text-slate-700 leading-relaxed">
            <span className="font-bold text-slate-900">Ownership &amp; Consent:</span> I confirm that I own and hold the legal rights to these photographs,
            and I consent to their display to prospective matrimonial applicants on Bandhanika under my chosen privacy settings.
          </span>
        </label>
      </div>

      {/* Upload Box */}
      <div className="border-2 border-dashed border-slate-300 hover:border-rose-400 rounded-2xl p-6 text-center transition bg-slate-50/50">
        <input
          ref={fileInputRef}
          type="file"
          id="photo-upload-input"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleFileChange}
          disabled={!draft.photosConsent || draft.photos.length >= 6 || processing}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <label
              htmlFor="photo-upload-input"
              className={`inline-block px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-sm ${!draft.photosConsent || draft.photos.length >= 6 || processing
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
                }`}
            >
              {processing ? 'Stripping EXIF & Processing...' : 'Select Photos to Upload'}
            </label>
            <p className="text-[11px] text-slate-500 mt-2">
              JPEG, PNG or WebP &middot; Max 5 MB &middot; Min 400 × 400px &middot; Up to 6 photos ({draft.photos.length}/6 uploaded)
            </p>
            {processing && uploadProgress > 0 && (
              <div className="w-48 mx-auto mt-2">
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-600 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[10px] text-rose-700 font-semibold mt-1">Uploading {uploadProgress}%</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {uploadError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {errors['photos'] && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errors['photos']}</span>
        </div>
      )}

      {/* Photo Gallery Grid */}
      {draft.photos.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Uploaded Photos ({draft.photos.length} of 6)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {draft.photos.map((photo, index) => (
              <div
                key={photo.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                {/* Photo Preview Container */}
                <div className="relative aspect-square w-full bg-slate-100 overflow-hidden group">
                  <img
                    src={photo.url || photo.dataUrl}
                    alt="Profile photograph preview"
                    className={`w-full h-full object-cover transition duration-300 ${photo.isBlurred ? 'filter blur-md scale-105' : ''
                      }`}
                  />

                  {/* Status Badge (if from server) */}
                  {photo.status && (
                    <span
                      className={`absolute bottom-10 left-2 px-2 py-0.5 rounded text-[10px] font-bold shadow-sm ${photo.status === 'approved'
                          ? 'bg-emerald-600/90 text-white'
                          : photo.status === 'pending_scan'
                            ? 'bg-amber-600/90 text-white'
                            : 'bg-rose-700/90 text-white'
                        }`}
                    >
                      {photo.status === 'pending_scan' ? 'Pending Manual Review' : photo.status}
                    </span>
                  )}

                  {/* Main Photo Badge */}
                  {photo.isMain && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold shadow-sm flex items-center gap-1">
                      <Star className="w-3 h-3 fill-white" /> Main Profile Photo
                    </span>
                  )}

                  {/* Top-Right Quick Visibility Pill */}
                  <div className="absolute top-2 right-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-black/60 text-white backdrop-blur-xs flex items-center gap-1 capitalize">
                      {photo.visibility === 'everyone' && <Eye className="w-3 h-3 text-emerald-400" />}
                      {photo.visibility === 'connections' && <ShieldCheck className="w-3 h-3 text-blue-400" />}
                      {photo.visibility === 'private' && <Lock className="w-3 h-3 text-amber-400" />}
                      {photo.visibility}
                    </span>
                  </div>

                  {/* Bottom Action Bar inside Preview */}
                  <div className="absolute bottom-2 inset-x-2 flex items-center justify-between opacity-90 sm:opacity-0 group-hover:opacity-100 transition bg-black/50 p-1 rounded-lg backdrop-blur-xs">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => movePhoto(index, 'left')}
                        disabled={index === 0}
                        className="p-1 text-white hover:text-rose-300 disabled:opacity-30"
                        title="Move Left"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhoto(index, 'right')}
                        disabled={index === draft.photos.length - 1}
                        className="p-1 text-white hover:text-rose-300 disabled:opacity-30"
                        title="Move Right"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      className="p-1 text-rose-300 hover:text-rose-100"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Per-Photo Settings Controls */}
                <div className="p-3 space-y-2 text-xs border-t border-slate-100 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    {!photo.isMain ? (
                      <button
                        type="button"
                        onClick={() => setMainPhoto(photo.id)}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-800"
                      >
                        Set as Main Photo
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium">Default Avatar</span>
                    )}

                    {/* Blur Until Connected Toggle */}
                    <button
                      type="button"
                      onClick={() => updatePhotoProps(photo.id, { isBlurred: !photo.isBlurred })}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-slate-900"
                      title="Blur photo for unverified users"
                    >
                      {photo.isBlurred ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-rose-600" />
                          <span className="text-rose-700 font-medium">Blurred</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-slate-400" />
                          <span>Visible</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Photo Visibility Selector */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-[11px] text-slate-500">Who can see:</span>
                    <select
                      value={photo.visibility}
                      onChange={(e) => updatePhotoProps(photo.id, { visibility: e.target.value as any })}
                      className="text-[11px] font-medium bg-white border border-slate-200 rounded px-1.5 py-0.5"
                    >
                      <option value="everyone">Everyone</option>
                      <option value="connections">Connections Only</option>
                      <option value="private">Private Gallery</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
