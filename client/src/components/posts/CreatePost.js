import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Send, Hash } from 'lucide-react';

const CreatePost = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchTopics();
  }, []);

  const fetchTopics = async () => {
    try {
      const response = await axios.get('/api/topics');
      setTopics(response.data.topics || []);
    } catch (error) {
      console.error('Failed to fetch topics:', error);
      toast.error('Failed to load topics');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) {
      toast.error('Please fill in both title and content');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const postData = {
        title: title.trim(),
        body: content.trim(),
        targetType: selectedTopic ? 'topic' : 'user',
        targetId: selectedTopic || user.id
      };

      const response = await axios.post('/api/posts', postData);
      
      toast.success('Post created successfully!');
      navigate(`/posts/${response.data.post.id}`);
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to create post';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreview = () => {
    // Toggle preview mode (you can implement markdown preview here)
    toast.info('Preview feature coming soon!');
  };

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
        
        <h1 className="text-3xl font-bold text-gray-900">Create New Post</h1>
        <p className="mt-2 text-gray-600">
          Share your thoughts, updates, or questions with the alumni network
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
            Post Title *
          </label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input w-full"
            placeholder="Enter a compelling title for your post..."
            maxLength={200}
            required
          />
          <p className="mt-1 text-sm text-gray-500">
            {title.length}/200 characters
          </p>
        </div>

        {/* Topic Selection */}
        <div>
          <label htmlFor="topic" className="block text-sm font-medium text-gray-700 mb-2">
            <Hash className="inline h-4 w-4 mr-1" />
            Topic (Optional)
          </label>
          <select
            id="topic"
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="input w-full"
          >
            <option value="">Select a topic...</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-sm text-gray-500">
            Choose a topic to help others discover your post
          </p>
        </div>

        {/* Content */}
        <div>
          <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
            Post Content *
          </label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            className="textarea w-full"
            placeholder="Write your post content here... You can use markdown formatting for rich text."
            required
          />
          <div className="mt-2 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {content.length} characters
            </p>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={handlePreview}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                Preview
              </button>
            </div>
          </div>
        </div>

        {/* Markdown Help */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Markdown Tips:</h3>
          <div className="text-sm text-gray-600 space-y-1">
            <p><code>**bold**</code> for <strong>bold text</strong></p>
            <p><code>*italic*</code> for <em>italic text</em></p>
            <p><code># Heading</code> for headings</p>
            <p><code>[link](url)</code> for links</p>
            <p><code>- item</code> for bullet lists</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          
          <button
            type="submit"
            className="btn-primary"
            disabled={isSubmitting || !title.trim() || !content.trim()}
          >
            {isSubmitting ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating...
              </div>
            ) : (
              <div className="flex items-center">
                <Send className="h-4 w-4 mr-2" />
                Create Post
              </div>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;
