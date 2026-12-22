/**
 * Gmail scanner for the job tracker.
 * Paste this file into script.google.com, set INGEST_URL and API_KEY, then run install().
 */
var SEARCH_QUERY =
  'newer_than:2d -label:jobtracker-processed (from:greenhouse.io OR from:greenhouse-mail.io OR from:lever.co OR from:hire.lever.co OR from:ashbyhq.com OR from:myworkday.com OR from:icims.com OR from:smartrecruiters.com OR subject:(application OR applying OR interview OR assessment OR "next steps"))';
var PROCESSED_LABEL = 'jobtracker-processed';
var BATCH_SIZE = 25;
var BODY_LIMIT = 4000;

function install() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var index = 0; index < triggers.length; index += 1) {
    if (triggers[index].getHandlerFunction() === 'scan') {
      ScriptApp.deleteTrigger(triggers[index]);
    }
  }
  ScriptApp.newTrigger('scan').timeBased().everyMinutes(15).create();
}

function scan() {
  var properties = PropertiesService.getScriptProperties();
  var ingestUrl = properties.getProperty('INGEST_URL');
  var apiKey = properties.getProperty('API_KEY');
  if (!ingestUrl || !apiKey) {
    console.error('Set INGEST_URL and API_KEY in Script properties.');
    return;
  }

  var label =
    GmailApp.getUserLabelByName(PROCESSED_LABEL) || GmailApp.createLabel(PROCESSED_LABEL);
  var threads = GmailApp.search(SEARCH_QUERY, 0, BATCH_SIZE);
  var messages = [];
  var originals = [];

  for (var threadIndex = 0; threadIndex < threads.length; threadIndex += 1) {
    var threadMessages = threads[threadIndex].getMessages();
    for (var messageIndex = 0; messageIndex < threadMessages.length; messageIndex += 1) {
      if (messages.length >= BATCH_SIZE) break;
      var message = threadMessages[messageIndex];
      var from = message.getFrom() || '';
      var subject = message.getSubject() || '';
      var body = message.getPlainBody() || '';
      originals.push(message);
      if (shouldIgnoreGitHubNoise(from, subject, body)) continue;
      messages.push({
        gmail_message_id: message.getId(),
        from: from,
        subject: subject,
        snippet: body.slice(0, 180),
        body: body.slice(0, BODY_LIMIT),
        received_at: message.getDate().toISOString(),
      });
    }
  }

  if (messages.length > 0) {
    var response = UrlFetchApp.fetch(ingestUrl, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + apiKey },
      payload: JSON.stringify({ messages: messages }),
      muteHttpExceptions: true,
    });
    var code = response.getResponseCode();
    if (code < 200 || code >= 300) {
      console.error('Ingest failed', code, response.getContentText());
      return;
    }
  }

  for (var labelIndex = 0; labelIndex < originals.length; labelIndex += 1) {
    originals[labelIndex].getThread().addLabel(label);
  }
}

function shouldIgnoreGitHubNoise(from, subject, body) {
  var haystack = String(subject || '') + '\n' + String(body || '');
  var lowerFrom = String(from || '').toLowerCase();
  var lowerHaystack = haystack.toLowerCase();
  if (looksLikeApplicationProcess(lowerHaystack)) return false;
  if (isGitHubAccountAppNotice(lowerFrom, lowerHaystack)) return true;
  if (isGitHubJobAlert(lowerFrom, String(subject || '').toLowerCase(), lowerHaystack)) return true;
  return false;
}

function looksLikeApplicationProcess(haystack) {
  var phrases = [
    'thank you for applying',
    'thanks for applying',
    'thank you for your application',
    'thanks for your application',
    'received your application',
    'application received',
    'your application to',
    'your application for',
    'your application was',
    'your application has',
    'interview',
    'phone screen',
    'unfortunately',
    'not moving forward',
    'offer letter',
    'pleased to offer',
  ];
  for (var index = 0; index < phrases.length; index += 1) {
    if (haystack.indexOf(phrases[index]) !== -1) return true;
  }
  return false;
}

function isGitHubAccountAppNotice(from, haystack) {
  var githubMail =
    from.indexOf('github.com') !== -1 ||
    haystack.indexOf('[github]') !== -1 ||
    haystack.indexOf('the github team') !== -1;
  if (!githubMail) return false;
  return (
    haystack.indexOf('third-party oauth application') !== -1 ||
    haystack.indexOf('third-party github application') !== -1 ||
    (haystack.indexOf('oauth application') !== -1 &&
      haystack.indexOf('added to your account') !== -1) ||
    (haystack.indexOf('github application') !== -1 &&
      haystack.indexOf('added to your account') !== -1)
  );
}

function isGitHubJobAlert(from, subject, haystack) {
  var githubCareers =
    from.indexOf('githubinc') !== -1 ||
    from.indexOf('github.careers') !== -1 ||
    ((from.indexOf('icims.com') !== -1 || from.indexOf('nurture.icims.com') !== -1) &&
      (from.indexOf('github') !== -1 || haystack.indexOf('github') !== -1)) ||
    (subject.indexOf('github') !== -1 &&
      (subject.indexOf('job') !== -1 || subject.indexOf('opportunit') !== -1));
  if (!githubCareers) return false;
  return (
    subject.indexOf('new job opportunit') !== -1 ||
    subject.indexOf('job opportunities at github') !== -1 ||
    subject.indexOf('based on your search') !== -1 ||
    subject.indexOf('job alert') !== -1 ||
    haystack.indexOf('match your saved search') !== -1 ||
    haystack.indexOf('job alerts from github') !== -1 ||
    haystack.indexOf('signed up for job alerts') !== -1
  );
}
