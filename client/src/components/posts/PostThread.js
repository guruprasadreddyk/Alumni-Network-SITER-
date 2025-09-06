import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, MessageSquare, Send, Clock, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const PostThread = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchPostAndReplies();
  }, [postId]);

  const fetchPostAndReplies = async () => {
    try {
      setLoading(true);
      const [postResponse, repliesResponse] = await Promise.all([
        axios.get(`/api/posts/${postId}`),
        axios.get(`/api/posts/${postId}/replies`)
      ]);
      
      setPost(postResponse.data.post);
      setReplies(repliesResponse.data.replies || []);
    } catch (error) {
      console.error('Failed to fetch post:', error);
      toast.error('Failed to load post');
      navigate('/timeline');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    
    if (!replyContent.trim()) {
      toast.error('Please enter a reply');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const replyData = {
        title: `Reply to: ${post.title}`,
        body: replyContent.trim(),
        parentId: postId,
        targetType: post.targetType,
        targetId: post.targetId
      };

      const response = await axios.post('/api/posts', replyData);
      
      toast.success('Reply posted successfully!');
      setReplyContent('');
      fetchPostAndReplies(); // Refresh the thread
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to post reply';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const getTargetDisplay = (post) => {
    switch (post.targetType) {
      case 'group':
        return { type: 'Group', color: 'bg-blue-100 text-blue-800' };
      case 'topic':
        return { type: 'Topic', color: 'bg-green-100 text-green-800' };
      case 'user':
        return { type: 'Direct Message', color: 'bg-purple-100 text-purple-800' };
      case 'event':
        return { type: 'Event', color: 'bg-orange-100 text-orange-800' };
      default:
        return { type: 'Unknown', color: 'bg-gray-100 text-gray-800' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Post Not Found</h1>
          <p className="text-gray-600 mb-6">The post you're looking for doesn't exist or has been removed.</p>
          <button
            onClick={() => navigate('/timeline')}
            className="btn-primary"
          >
            Back to Timeline
          </button>
        </div>
      </div>
    );
  }

  const targetInfo = getTargetDisplay(post);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>
      </div>

      {/* Main Post */}
      <div className="card mb-8">
        <div className="card-body">
          {/* Post Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-lg font-medium text-primary-700">
                  {post.author.firstName.charAt(0)}
                </span>
              </div>
              <div>
                <p className="text-lg font-medium text-gray-900">
                  {post.author.firstName} {post.author.lastName}
                </p>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Clock className="h-4 w-4" />
                  <span>{formatDate(post.createdAt)}</span>
                  <span>•</span>
                  <span className={`badge ${targetInfo.color}`}>
                    {targetInfo.type}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Post Content */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              {post.title}
            </h1>
            <div className="prose prose-gray max-w-none">
              <ReactMarkdown>{post.body}</ReactMarkdown>
            </div>
          </div>

          {/* Post Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <MessageSquare className="h-4 w-4" />
                <span>{replies.length} {replies.length === 1 ? 'reply' : 'replies'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Replies */}
      {replies.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            Replies ({replies.length})
          </h2>
          <div className="space-y-6">
            {replies.map((reply) => (
              <div key={reply.id} className="card ml-8 border-l-4 border-primary-200">
                <div className="card-body">
                  {/* Reply Header */}
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-700">
                        {reply.author.firstName.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {reply.author.firstName} {reply.author.lastName}
                      </p>
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <Clock className="h-4 w-4" />
                        <span>{formatDate(reply.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Reply Content */}
                  <div className="prose prose-sm prose-gray max-w-none">
                    <ReactMarkdown>{reply.body}</ReactMarkdown>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reply Form */}
      <div className="card">
        <div className="card-body">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Add a Reply
          </h3>
          
          <form onSubmit={handleSubmitReply}>
            <div className="mb-4">
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                rows={4}
                className="textarea w-full"
                placeholder="Write your reply here... You can use markdown formatting."
                required
              />
            </div>
            
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {replyContent.length} characters
              </p>
              
              <button
                type="submit"
                className="btn-primary"
                disabled={isSubmitting || !replyContent.trim()}
              >
                {isSubmitting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Posting...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <Send className="h-4 w-4 mr-2" />
                    Post Reply
                  </div>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostThread;
