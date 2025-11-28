import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Briefcase, MapPin, Clock, Users, Edit, Trash2, Eye, 
  CheckCircle, XCircle, Mail, Phone, FileText, Plus, User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { useLanguage } from "../components/LanguageContext";

export default function EmployerDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [user, setUser] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplications, setShowApplications] = useState(false);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {
      base44.auth.redirectToLogin(window.location.pathname);
    });
  }, []);

  const { data: jobs = [], isLoading: jobsLoading } = useQuery({
    queryKey: ['employer-jobs', user?.email],
    queryFn: () => base44.entities.Job.filter({ created_by: user.email }, "-created_date"),
    enabled: !!user,
    initialData: []
  });

  const { data: allApplications = [] } = useQuery({
    queryKey: ['all-applications'],
    queryFn: () => base44.entities.Application.list("-created_date"),
    initialData: []
  });

  const deleteJobMutation = useMutation({
    mutationFn: (jobId) => base44.entities.Job.delete(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
      toast.success("Job deleted successfully!");
    },
    onError: () => toast.error("Failed to delete job")
  });

  const updateApplicationMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Application.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-applications'] });
      toast.success("Application status updated!");
    },
    onError: () => toast.error("Failed to update application")
  });

  const getApplicationsForJob = (jobId) => {
    return allApplications.filter(app => app.job_id === jobId);
  };

  const handleDelete = (jobId) => {
    if (window.confirm("Are you sure you want to delete this job posting?")) {
      deleteJobMutation.mutate(jobId);
    }
  };

  const handleViewApplications = (job) => {
    setSelectedJob(job);
    setShowApplications(true);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      reviewed: "bg-blue-100 text-blue-800",
      interview: "bg-purple-100 text-purple-800",
      accepted: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800"
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (jobsLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4" />
          <div className="grid gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-gray-200 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t('employerDashboard')}</h1>
            <p className="text-gray-600 mt-1">{t('manageJobPostings')}</p>
          </div>
          <Link to={createPageUrl("PostJob")}>
            <Button className="bg-orange-500 hover:bg-orange-600">
              <Plus className="w-4 h-4 mr-2" />
              {t('postNewJob')}
            </Button>
          </Link>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{jobs.length}</p>
                <p className="text-sm text-gray-600">{t('activeJobs')}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {jobs.reduce((sum, job) => sum + getApplicationsForJob(job.id).length, 0)}
                </p>
                <p className="text-sm text-gray-600">{t('totalApplications')}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {allApplications.filter(app => app.status === 'pending').length}
                </p>
                <p className="text-sm text-gray-600">{t('pendingReview')}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Jobs List */}
        {jobs.length === 0 ? (
          <Card className="p-12 text-center">
            <Briefcase className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('noJobsPosted')}</h3>
            <p className="text-gray-600 mb-6">{t('startPosting')}</p>
            <Link to={createPageUrl("PostJob")}>
              <Button className="bg-orange-500 hover:bg-orange-600">
                <Plus className="w-4 h-4 mr-2" />
                {t('postFirstJob')}
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => {
              const applications = getApplicationsForJob(job.id);
              const pendingCount = applications.filter(app => app.status === 'pending').length;
              
              return (
                <Card key={job.id} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
                          <p className="text-gray-600">{job.company}</p>
                        </div>
                        <Badge className={job.status === 'open' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                          {job.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                        {job.region && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{job.city}, {job.region}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{t('postedOn')} {format(new Date(job.created_date), "MMM d, yyyy")}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          <span>{applications.length} {t('application')}{applications.length !== 1 ? 's' : ''}</span>
                          {pendingCount > 0 && (
                            <Badge className="ml-1 bg-yellow-100 text-yellow-800 text-xs">
                              {pendingCount} {t('newLabel')}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(job.categories || []).slice(0, 3).map((cat, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {cat.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex lg:flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(createPageUrl(`JobDetail?id=${job.id}`))}
                        className="flex-1 lg:flex-none"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        {t('view')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewApplications(job)}
                        className="flex-1 lg:flex-none"
                        disabled={applications.length === 0}
                      >
                        <Users className="w-4 h-4 mr-2" />
                        {t('applications')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(createPageUrl(`EditJob?id=${job.id}`))}
                        className="flex-1 lg:flex-none"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        {t('edit')}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(job.id)}
                        disabled={deleteJobMutation.isPending}
                        className="flex-1 lg:flex-none"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        {t('deleteAction')}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Applications Dialog */}
        <Dialog open={showApplications} onOpenChange={setShowApplications}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {t('applicationsFor')} {selectedJob?.title}
              </DialogTitle>
            </DialogHeader>

            {selectedJob && (
              <div className="space-y-4 mt-4">
                {getApplicationsForJob(selectedJob.id).length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">{t('noApplicationsYet')}</p>
                  </div>
                ) : (
                  getApplicationsForJob(selectedJob.id).map((app) => (
                    <Card key={app.id} className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div>
                            <h4 className="text-lg font-semibold text-gray-900">{app.applicant_name}</h4>
                            <p className="text-sm text-gray-600">
                              Applied {format(new Date(app.created_date), "MMM d, yyyy")}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              const profiles = await base44.entities.JobSeeker.filter({ created_by: app.created_by });
                              if (profiles.length > 0) {
                                navigate(createPageUrl(`JobSeekerProfile?id=${profiles[0].id}`));
                              } else {
                                toast.error("Applicant profile not found");
                              }
                            }}
                          >
                            <User className="w-4 h-4 mr-2" />
                            {t('viewProfile')}
                          </Button>
                        </div>
                        <Badge className={getStatusColor(app.status)}>
                          {app.status}
                        </Badge>
                      </div>

                      <div className="space-y-3 mb-4">
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <a href={`mailto:${app.applicant_email}`} className="text-orange-600 hover:underline">
                            {app.applicant_email}
                          </a>
                        </div>
                        {app.applicant_phone && (
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="w-4 h-4 text-gray-400" />
                            <a href={`tel:${app.applicant_phone}`} className="text-orange-600 hover:underline">
                              {app.applicant_phone}
                            </a>
                          </div>
                        )}
                        {app.years_experience && (
                          <p className="text-sm text-gray-600">
                            <strong>{t('experience')}:</strong> {app.years_experience} {t('years')}
                          </p>
                        )}
                        {app.certifications && app.certifications.length > 0 && (
                          <div className="text-sm">
                            <strong className="text-gray-700">{t('certifications')}:</strong>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {app.certifications.map((cert, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {cert}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {app.cover_letter && (
                        <div className="mb-4">
                          <p className="text-sm font-semibold text-gray-700 mb-2">{t('coverLetterLabel')}</p>
                          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg whitespace-pre-line">
                            {app.cover_letter}
                          </p>
                        </div>
                      )}

                      {app.resume_url && (
                        <div className="mb-4">
                          <a
                            href={app.resume_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-orange-600 hover:underline"
                          >
                            <FileText className="w-4 h-4" />
                            {t('viewResume')}
                          </a>
                        </div>
                      )}

                      <div className="flex gap-2 pt-4 border-t">
                        {app.status !== 'accepted' && (
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => updateApplicationMutation.mutate({ id: app.id, status: 'accepted' })}
                            disabled={updateApplicationMutation.isPending}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            {t('accept')}
                          </Button>
                        )}
                        {app.status !== 'interview' && app.status !== 'accepted' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateApplicationMutation.mutate({ id: app.id, status: 'interview' })}
                            disabled={updateApplicationMutation.isPending}
                          >
                            <Users className="w-4 h-4 mr-2" />
                            {t('interview')}
                          </Button>
                        )}
                        {app.status !== 'rejected' && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateApplicationMutation.mutate({ id: app.id, status: 'rejected' })}
                            disabled={updateApplicationMutation.isPending}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            {t('reject')}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}