const functions = require('firebase-functions');
const admin = require('firebase-admin');
const cors = require('cors');

admin.initializeApp();

// Configure CORS properly
const corsHandler = cors({ origin: true });

exports.createEmployee = functions.https.onRequest((req, res) => {
  // Handle CORS preflight
  corsHandler(req, res, async () => {
    // Only allow POST requests
    if (req.method !== 'POST') {
      res.status(405).send({ error: 'Method not allowed' });
      return;
    }
    
    // Check authentication from the request
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).send({ error: 'Unauthorized' });
      return;
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    
    try {
      // Verify the Firebase ID token
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const uid = decodedToken.uid;
      
      const { email, password, name, companyName } = req.body;
      
      if (!email || !password || !name || !companyName) {
        res.status(400).send({ error: 'Missing required fields' });
        return;
      }
      
      if (password.length < 6) {
        res.status(400).send({ error: 'Password must be at least 6 characters' });
        return;
      }
      
      // Check if company exists
      const companyDoc = await admin.firestore()
        .doc(`companies/${companyName}`)
        .get();
      
      if (!companyDoc.exists) {
        res.status(404).send({ error: 'Company not found' });
        return;
      }
      
      // Verify admin exists and is admin
      const adminDoc = await admin.firestore()
        .doc(`companies/${companyName}/users/${uid}`)
        .get();
      
      if (!adminDoc.exists || adminDoc.data()?.role !== 'admin') {
        res.status(403).send({ error: 'Only admins can create employees' });
        return;
      }
      
      // Create user in Firebase Auth
      const userRecord = await admin.auth().createUser({
        email: email,
        password: password,
        displayName: name,
      });
      
      // Create Firestore document
      await admin.firestore()
        .doc(`companies/${companyName}/users/${userRecord.uid}`)
        .set({
          uid: userRecord.uid,
          name: name,
          email: email,
          role: 'employee',
          companyName: companyName,
          createdAt: new Date().toISOString(),
          status: 'active',
          theme: 'dark'
        });
      
      res.status(200).send({ 
        success: true, 
        uid: userRecord.uid,
        message: `Employee ${name} created successfully`
      });
      
    } catch (error) {
      console.error('Create employee error:', error);
      
      if (error.code === 'auth/email-already-exists') {
        res.status(409).send({ error: 'Email already exists' });
      } else if (error.code === 'auth/invalid-password') {
        res.status(400).send({ error: 'Password must be at least 6 characters' });
      } else {
        res.status(500).send({ error: error.message });
      }
    }
  });
});