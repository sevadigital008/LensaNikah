
import React from 'react';
import { PhotoData, SyncStatus } from '../types';
import { Cloud, CheckCircle, AlertCircle, Loader2, Tag } from 'lucide-react';

interface RecentFeedProps {
  photos: PhotoData[];
}

export const RecentFeed: React.FC<RecentFeedProps> = ({ photos }) => {
  if (photos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-8">
        <Cloud size={48} className="mb-4 opacity-50" />
        <p>Belum ada foto.</p>
        <p className="text-sm text-center">Mulai sesi untuk mengabadikan momen.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4 overflow-y-auto max-h-[calc(100vh-250px)]">
      {photos.map((photo) => (
        <div key={photo.id} className="group relative aspect-square bg-slate-900 rounded-lg overflow-hidden border border-slate-700 shadow-sm transition-transform hover:scale-[1.02]">
          <img 
            src={photo.url} 
            alt="Recent shot" 
            className="w-full h-full object-cover"
          />
          
          {/* Overlay Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
             {photo.aiAnalysis && (
               <div className="mb-2">
                 <p className="text-white text-xs font-bold truncate">{photo.aiAnalysis.suggestedFilename}</p>
                 <div className="flex flex-wrap gap-1 mt-1">
                   {photo.aiAnalysis.tags.slice(0, 2).map(tag => (
                     <span key={tag} className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded flex items-center">
                       <Tag size={8} className="mr-1" /> {tag}
                     </span>
                   ))}
                 </div>
               </div>
             )}
          </div>

          {/* Sync Status Badge */}
          <div className="absolute top-2 right-2">
            {photo.syncStatus === SyncStatus.UPLOADING && (
              <div className="bg-blue-500/20 backdrop-blur-md p-1.5 rounded-full border border-blue-500/50">
                <Loader2 size={14} className="text-blue-400 animate-spin" />
              </div>
            )}
            {photo.syncStatus === SyncStatus.COMPLETED && (
              <div className="bg-green-500/20 backdrop-blur-md p-1.5 rounded-full border border-green-500/50">
                <CheckCircle size={14} className="text-green-400" />
              </div>
            )}
            {photo.syncStatus === SyncStatus.FAILED && (
              <div className="bg-red-500/20 backdrop-blur-md p-1.5 rounded-full border border-red-500/50">
                <AlertCircle size={14} className="text-red-400" />
              </div>
            )}
            {photo.syncStatus === SyncStatus.PENDING && (
              <div className="bg-slate-500/20 backdrop-blur-md p-1.5 rounded-full border border-slate-500/50">
                <Cloud size={14} className="text-slate-300" />
              </div>
            )}
          </div>

          {/* AI Rating Badge */}
          {photo.aiAnalysis && (
            <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md px-2 py-0.5 rounded text-xs font-bold text-yellow-400 border border-yellow-500/30">
              ★ {photo.aiAnalysis.rating}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
