
import React, { useState } from 'react';
import { BlogPost } from '../types';
import { ArrowLeft, Calendar, User, ChevronRight, BookOpen } from 'lucide-react';

interface BlogPageProps {
  posts: BlogPost[];
  onBack: () => void;
}

const BlogPage: React.FC<BlogPageProps> = ({ posts, onBack }) => {
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  if (selectedPost) {
    return (
      <div className="min-h-screen bg-white font-sans">
        <nav className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-gray-200 z-50 px-4 py-4 flex items-center justify-between">
             <button onClick={() => setSelectedPost(null)} className="flex items-center gap-2 text-gray-600 hover:text-black transition-colors">
                 <ArrowLeft size={20} /> Back to Blog
             </button>
             <span className="font-bold text-gray-800 hidden sm:block">Stanley's Journal</span>
             <div className="w-8"></div> {/* Spacer */}
        </nav>
        
        <article className="max-w-3xl mx-auto px-6 py-12">
            <div className="mb-8">
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                    <span className="flex items-center gap-1"><Calendar size={14}/> {selectedPost.date}</span>
                    <span className="flex items-center gap-1"><User size={14}/> {selectedPost.author}</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-6">{selectedPost.title}</h1>
                {selectedPost.imageUrl && (
                    <div className="w-full h-64 md:h-96 rounded-2xl overflow-hidden mb-8 shadow-lg">
                        <img src={selectedPost.imageUrl} alt={selectedPost.title} className="w-full h-full object-cover" />
                    </div>
                )}
            </div>
            
            <div className="prose prose-lg prose-green mx-auto text-gray-700 whitespace-pre-wrap leading-relaxed">
                {selectedPost.content}
            </div>
        </article>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* Header */}
      <div className="relative bg-[#075E54] text-white py-16 px-6 overflow-hidden">
        <div className="absolute inset-0 z-0">
            <img 
                src="https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=2574&auto=format&fit=crop" 
                alt="Blog Background" 
                className="w-full h-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#075E54]/90 to-[#075E54]/60"></div>
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
           <button onClick={onBack} className="mb-8 text-white/70 hover:text-white flex items-center gap-2 transition-colors">
               <ArrowLeft size={20} /> Back to Home
           </button>
           <div className="flex flex-col md:flex-row justify-between items-end gap-6">
               <div>
                   <h1 className="text-2xl font-bold tracking-tight mb-2">The Daily Brew</h1>
                   <p className="text-lg text-green-100 max-w-2xl">News, updates, and stories from behind the counter at Stanley's Cafe.</p>
               </div>
               <BookOpen size={48} className="text-white/20" />
           </div>
        </div>
      </div>

      {/* Blog Grid */}
      <div className="max-w-6xl mx-auto px-6 py-16">
          {posts.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                      <BookOpen size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-700">No posts yet</h3>
                  <p className="text-gray-500">Check back soon for updates!</p>
              </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {posts.map((post) => (
                      <div 
                        key={post.id} 
                        className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col h-full cursor-pointer transform hover:-translate-y-1"
                        onClick={() => setSelectedPost(post)}
                      >
                          <div className="h-56 overflow-hidden relative bg-gray-200">
                              {post.imageUrl ? (
                                  <img 
                                    src={post.imageUrl} 
                                    alt={post.title} 
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                  />
                              ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                                      <BookOpen size={48} className="opacity-20"/>
                                  </div>
                              )}
                              <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-gray-800 shadow-sm">
                                  {post.date}
                              </div>
                          </div>
                          <div className="p-6 flex flex-col flex-1">
                              <div className="mb-auto">
                                  <h2 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-[#075E54] transition-colors line-clamp-2">
                                      {post.title}
                                  </h2>
                                  <p className="text-gray-600 text-sm line-clamp-3 mb-4 leading-relaxed">
                                      {post.excerpt}
                                  </p>
                              </div>
                              <div className="pt-4 border-t border-gray-50 flex items-center justify-between mt-4">
                                  <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                      <User size={12}/> {post.author}
                                  </span>
                                  <span className="text-[#075E54] font-bold text-sm flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                                      Read More <ChevronRight size={14} />
                                  </span>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
          )}
      </div>
    </div>
  );
};

export default BlogPage;
