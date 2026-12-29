import { supabase } from '../config/supabase';

export async function uploadGymMedia(
  file: File,
  folder: 'logos' | 'members' | 'qrcodes',
  gymId: string
): Promise<string> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const safeExt = ext || 'jpg';
  const filePath = `${gymId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error: uploadError } = await supabase.storage
    .from('gym-media')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || 'image/jpeg',
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('gym-media').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error('Could not generate public URL for uploaded image.');
  }
  return data.publicUrl;
}
