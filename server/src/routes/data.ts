import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../prisma';
import jwt from 'jsonwebtoken';

const router = Router();

// Middleware to check auth
const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, process.env.JWT_SECRET || 'secret', (err: any, user: any) => {
        if (err) return res.sendStatus(403);
        (req as any).user = user;
        next();
    });
};

router.use(authenticateToken);

// Get User Data (Dashboard load)
router.get('/userdata', async (req: Request, res: Response) => {
    const userId = (req as any).user.userId;

    try {
        const syllabus = await prisma.subject.findMany({
            where: { userId },
            include: { topics: true },
        });

        const tasks = await prisma.studyTask.findMany({
            where: { userId },
        });

        const scores = await prisma.mockTestScore.findMany({
            where: { userId },
            orderBy: { date: 'desc' },
        });

        // Parse sectionScores for scores
        const parsedScores = scores.map(s => ({
            ...s,
            sectionScores: JSON.parse(s.sectionScores)
        }));

        res.json({
            userId,
            syllabus,
            tasks,
            scores: parsedScores
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

// Update Topic
router.patch('/topics/:id', async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const updates = req.body;
    try {
        const topic = await prisma.topic.update({
            where: { id },
            data: updates
        });
        res.json(topic);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update topic' });
    }
});

// Delete Topic
router.delete('/topics/:id', async (req: Request, res: Response) => {
    const id = req.params.id as string;
    try {
        await prisma.topic.delete({
            where: { id }
        });
        res.json({ message: 'Topic deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete topic' });
    }
});

// Delete Subject
router.delete('/subjects/:id', async (req: Request, res: Response) => {
    const id = req.params.id as string;
    try {
        // Delete related topics first (if not handled by DB cascade)
        await prisma.topic.deleteMany({
            where: { subjectId: id }
        });
        await prisma.subject.delete({
            where: { id }
        });
        res.json({ message: 'Subject deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete subject' });
    }
});

// Add Task
router.post('/tasks', async (req: Request, res: Response) => {
    const userId = (req as any).user.userId;
    const { title, date } = req.body;
    try {
        const task = await prisma.studyTask.create({
            data: {
                title,
                date: new Date(date),
                completed: false,
                userId
            }
        });
        res.json(task);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create task' });
    }
});

// Toggle Task
router.patch('/tasks/:id', async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { completed } = req.body; // Expect boolean
    try {
        const task = await prisma.studyTask.update({
            where: { id },
            data: { completed }
        });
        res.json(task);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update task' });
    }
});

// Add Score
router.post('/scores', async (req: Request, res: Response) => {
    const userId = (req as any).user.userId;
    const { date, provider, obtainedMarks, totalMarks, percentile, sectionScores } = req.body;
    try {
        const score = await prisma.mockTestScore.create({
            data: {
                date: new Date(date),
                provider,
                obtainedMarks,
                totalMarks,
                percentile,
                sectionScores: JSON.stringify(sectionScores),
                userId
            }
        });
        res.json({ ...score, sectionScores: JSON.parse(score.sectionScores) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to add score' });
    }
});

// Initial Setup (Populate Syllabus)
// This is a helper endpoint to populate the syllabus for a new user if it's empty
router.post('/initialize-syllabus', async (req: Request, res: Response) => {
    const userId = (req as any).user.userId;
    const { initialSyllabus } = req.body; // Expects the INITIAL_SYLLABUS array structure

    try {
        // Simple transaction-like operations
        for (const subject of initialSyllabus) {
            const createdSubject = await prisma.subject.create({
                data: {
                    name: subject.name,
                    userId
                }
            });

            for (const topic of subject.topics) {
                await prisma.topic.create({
                    data: {
                        name: topic.name,
                        subjectId: createdSubject.id,
                        // default values are set in schema
                    }
                });
            }
        }
        res.json({ message: 'Syllabus initialized' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to initialize syllabus' });
    }
});

export default router;
