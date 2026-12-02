package com.taskflow.backend.dto;

public class TaskStatsDto {
    private long total;
    private long pending;
    private long inProgress;
    private long completed;
    private long highPriority;
    private long mediumPriority;
    private long lowPriority;
    private long overdue;
    private int completionRate;

    public TaskStatsDto() {
    }

    public TaskStatsDto(long total, long pending, long inProgress, long completed,
                        long highPriority, long mediumPriority, long lowPriority,
                        long overdue, int completionRate) {
        this.total = total;
        this.pending = pending;
        this.inProgress = inProgress;
        this.completed = completed;
        this.highPriority = highPriority;
        this.mediumPriority = mediumPriority;
        this.lowPriority = lowPriority;
        this.overdue = overdue;
        this.completionRate = completionRate;
    }

    public long getTotal() {
        return total;
    }

    public void setTotal(long total) {
        this.total = total;
    }

    public long getPending() {
        return pending;
    }

    public void setPending(long pending) {
        this.pending = pending;
    }

    public long getInProgress() {
        return inProgress;
    }

    public void setInProgress(long inProgress) {
        this.inProgress = inProgress;
    }

    public long getCompleted() {
        return completed;
    }

    public void setCompleted(long completed) {
        this.completed = completed;
    }

    public long getHighPriority() {
        return highPriority;
    }

    public void setHighPriority(long highPriority) {
        this.highPriority = highPriority;
    }

    public long getMediumPriority() {
        return mediumPriority;
    }

    public void setMediumPriority(long mediumPriority) {
        this.mediumPriority = mediumPriority;
    }

    public long getLowPriority() {
        return lowPriority;
    }

    public void setLowPriority(long lowPriority) {
        this.lowPriority = lowPriority;
    }

    public long getOverdue() {
        return overdue;
    }

    public void setOverdue(long overdue) {
        this.overdue = overdue;
    }

    public int getCompletionRate() {
        return completionRate;
    }

    public void setCompletionRate(int completionRate) {
        this.completionRate = completionRate;
    }
}

