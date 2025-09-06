import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Calendar, Clock, MapPin, Users, MessageSquare, Plus, CheckCircle, XCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const EventDetail = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [rsvps, setRsvps] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const [userRsvp, setUserRsvp] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyContent, setReplyContent] = useState('');

  useEffect(() => {
    fetchEventData();
  }, [eventId]);

  const fetchEventData = async () => {
    try {
      setLoading(true);
      const [eventResponse, rsvpsResponse, postsResponse] = await Promise.all([
        axios.get(`/api/events/${eventId}`),
        axios.get(`/api/events/${eventId}/rsvps`),
        axios.get(`/api/posts/event/${eventId}`)
      ]);
      
      setEvent(eventResponse.data.event);
      setRsvps(rsvpsResponse.data.rsvps || []);
      setPosts(postsResponse.data.posts || []);
      
      // Find user's RSVP
      const userRsvpData = rsvpsResponse.data.rsvps?.find(rsvp => rsvp.userId === user.id);
      setUserRsvp(userRsvpData || null);
    } catch (error) {
      console.error('Failed to fetch event data:', error);
      toast.error('Failed to load event information');
      navigate('/calendar');
    } finally {
      setLoading(false);
    }
  };

  const handleRsvp = async (status) => {
    setIsSubmitting(true);
    try {
      const rsvpData = {
        status: status,
        eventId: eventId,
        userId: user.id
      };

      await axios.post(`/api/events/${eventId}/rsvp`, rsvpData);
      toast.success(`Successfully ${status === 'attending' ? 'RSVPed' : 'declined'} the event!`);
      fetchEventData(); // Refresh data
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to update RSVP';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    
    if (!replyContent.trim()) {
      toast.error('Please enter a reply');
      return;
    }

    try {
      const replyData = {
        title: `Reply to: ${event.title}`,
        body: replyContent.trim(),
        targetType: 'event',
        targetId: eventId
      };

      await axios.post('/api/posts', replyData);
      
      toast.success('Reply posted successfully!');
      setReplyContent('');
      fetchEventData(); // Refresh the thread
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to post reply';
      toast.error(message);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRsvpCount = (status) => {
    return rsvps.filter(rsvp => rsvp.status === status).length;
  };

  const isEventCreator = event?.creatorId === user.id;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Event Not Found</h1>
          <p className="text-gray-600 mb-6">The event you're looking for doesn't exist or has been removed.</p>
          <button
            onClick={() => navigate('/calendar')}
            className="btn-primary"
          >
            Back to Calendar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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

      {/* Event Header */}
      <div className="card mb-8">
        <div className="card-body">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{event.title}</h1>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{formatDate(event.startDate)}</p>
                    <p className="text-sm text-gray-500">
                      {formatTime(event.startDate)} - {formatTime(event.endDate)}
                    </p>
                  </div>
                </div>
                
                {event.location && (
                  <div className="flex items-center space-x-3">
                    <MapPin className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Location</p>
                      <p className="text-sm text-gray-500">{event.location}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="prose prose-gray max-w-none mb-6">
                <ReactMarkdown>{event.description}</ReactMarkdown>
              </div>

              {/* RSVP Status */}
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Users className="h-5 w-5 text-gray-400" />
                  <span className="text-sm text-gray-600">
                    {getRsvpCount('attending')} attending • {getRsvpCount('declined')} declined
                  </span>
                </div>
                
                {userRsvp && (
                  <span className={`badge ${
                    userRsvp.status === 'attending' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {userRsvp.status === 'attending' ? 'You\'re attending' : 'You declined'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RSVP Actions */}
          {!userRsvp && (
            <div className="flex space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => handleRsvp('attending')}
                disabled={isSubmitting}
                className="btn-primary"
              >
                {isSubmitting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    I'm Attending
                  </div>
                )}
              </button>
              
              <button
                onClick={() => handleRsvp('declined')}
                disabled={isSubmitting}
                className="btn-secondary"
              >
                {isSubmitting ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                    Updating...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <XCircle className="h-4 w-4 mr-2" />
                    I Can't Attend
                  </div>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('details')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'details'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Calendar className="inline h-4 w-4 mr-2" />
              Event Details
            </button>
            <button
              onClick={() => setActiveTab('rsvps')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'rsvps'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Users className="inline h-4 w-4 mr-2" />
              RSVPs ({rsvps.length})
            </button>
            <button
              onClick={() => setActiveTab('discussion')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'discussion'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <MessageSquare className="inline h-4 w-4 mr-2" />
              Discussion ({posts.length})
            </button>
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'details' && (
          <div className="card">
            <div className="card-body">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Event Information</h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Description</h3>
                  <div className="mt-2 prose prose-sm prose-gray max-w-none">
                    <ReactMarkdown>{event.description}</ReactMarkdown>
                  </div>
                </div>
                
                {event.location && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Location</h3>
                    <p className="mt-1 text-sm text-gray-600">{event.location}</p>
                  </div>
                )}
                
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Date & Time</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    {formatDate(event.startDate)} from {formatTime(event.startDate)} to {formatTime(event.endDate)}
                  </p>
                </div>
                
                {event.maxAttendees && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Capacity</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      {getRsvpCount('attending')} of {event.maxAttendees} spots filled
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'rsvps' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Attending */}
              <div className="card">
                <div className="card-body">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                    Attending ({getRsvpCount('attending')})
                  </h3>
                  <div className="space-y-3">
                    {rsvps.filter(rsvp => rsvp.status === 'attending').map((rsvp) => (
                      <div key={rsvp.id} className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-green-700">
                            {rsvp.user.firstName.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {rsvp.user.firstName} {rsvp.user.lastName}
                          </p>
                          <p className="text-xs text-gray-500">
                            RSVPed {formatDate(rsvp.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Declined */}
              <div className="card">
                <div className="card-body">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <XCircle className="h-5 w-5 text-red-600 mr-2" />
                    Declined ({getRsvpCount('declined')})
                  </h3>
                  <div className="space-y-3">
                    {rsvps.filter(rsvp => rsvp.status === 'declined').map((rsvp) => (
                      <div key={rsvp.id} className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-red-700">
                            {rsvp.user.firstName.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {rsvp.user.firstName} {rsvp.user.lastName}
                          </p>
                          <p className="text-xs text-gray-500">
                            Declined {formatDate(rsvp.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'discussion' && (
          <div>
            {/* Posts */}
            {posts.length > 0 && (
              <div className="space-y-6 mb-8">
                {posts.map((post) => (
                  <div key={post.id} className="card">
                    <div className="card-body">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-primary-700">
                              {post.author.firstName.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {post.author.firstName} {post.author.lastName}
                            </p>
                            <p className="text-sm text-gray-500">
                              {formatDate(post.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="prose prose-sm prose-gray max-w-none">
                        <ReactMarkdown>{post.body}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Reply Form */}
            <div className="card">
              <div className="card-body">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Add to Discussion
                </h3>
                
                <form onSubmit={handleSubmitReply}>
                  <div className="mb-4">
                    <textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      rows={4}
                      className="textarea w-full"
                      placeholder="Share your thoughts about this event..."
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
                      disabled={!replyContent.trim()}
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Post Reply
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventDetail;
