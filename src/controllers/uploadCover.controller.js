const hostRepo = require('../repositories/host.repository');
const questionSetRepo = require('../repositories/questionSet.repository');
const { notFound, forbidden } = require('../errors/app-error');

async function resolveHostId(userId) {
  const host = await hostRepo.findByUserId(userId);
  if (!host) {
    throw forbidden('A host account is required to do that.', 'HOST_REQUIRED');
  }
  return host.host_id;
}

async function uploadCover(req, res) {
  const { id } = req.params;
  const questionSetId = Number(id);
  const hostId = await resolveHostId(req.user.user_id);

  const questionSet = await questionSetRepo.findQuestionSetById(questionSetId);
  if (!questionSet) {
    return res.status(404).json({ error: { code: 'QUESTION_SET_NOT_FOUND', message: 'Question set not found' } });
  }

  // Owner only (admins can also upload)
  if (questionSet.host_id !== hostId && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not your question set.' } });
  }

  if (!req.file) {
    return res.status(400).json({ error: { code: 'COVER_REQUIRED', message: 'Send one picture in the form field "cover".' } });
  }

  const pictureUrl = `/uploads/covers/${req.file.filename}`;
  await questionSetRepo.updateQuestionSet(questionSetId, hostId, { picture: pictureUrl });

  res.status(200).json({ picture: pictureUrl });
}

module.exports = { uploadCover };
