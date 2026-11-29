-- Authorized research role only. Run via psql with an approved database login.
\copy (select * from research_private.export_participants order by participant_id) to 'research-participants.csv' csv header
\copy (select * from research_private.export_assessment_items order by participant_id,kind,occurrence,item_id) to 'research-items.csv' csv header
\copy (select * from research_private.export_learning_events order by participant_id,event_number) to 'research-learning-events.csv' csv header
\copy (select * from research_private.export_journey_responses order by participant_id,interaction_id,attempt_number) to 'research-journey-responses.csv' csv header
\copy (select * from research_private.export_viewing order by participant_id,playthrough_number,sequence_id) to 'research-viewing.csv' csv header
