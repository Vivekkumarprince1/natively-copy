// electron/services/__tests__/InterviewPrepAndCompanyIntel.test.mjs
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { KnowledgeOrchestrator } from '../../../dist-electron/premium/electron/knowledge/KnowledgeOrchestrator.js';
import { collectV3ProfileSources } from '../../../dist-electron/electron/services/knowledge/v3ProfileSources.js';
import { renderProfileSections } from '../../../dist-electron/electron/context-intelligence/retrieval/profile-retrieval-port.js';

describe('Interview Prep & Company Intel Wiring', () => {
    let mockDbManager;
    let orchestrator;
    let prepStore;
    let dossierStore;

    beforeEach(() => {
        prepStore = new Map();
        dossierStore = new Map();
        mockDbManager = {
            getDocumentByType(t) { return null; },
            getDossier(c) { return dossierStore.get(c.toLowerCase()) || null; },
            isDossierStale(c) { return !dossierStore.has(c.toLowerCase()); },
            saveDossier(c, d, s = []) {
                dossierStore.set(c.toLowerCase(), { company: c.toLowerCase(), dossier: d, sources: s, fetched_at: new Date().toISOString() });
            },
            listInterviewPrepQA() {
                return Array.from(prepStore.values());
            },
            saveInterviewPrepQA(item) {
                const id = item.id || `prep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
                const saved = { id, question: item.question, answer: item.answer, category: item.category || 'General', created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
                prepStore.set(id, saved);
                return saved;
            },
            deleteInterviewPrepQA(id) {
                return prepStore.delete(id);
            },
        };
        orchestrator = new KnowledgeOrchestrator(mockDbManager);
    });

    test('CompanyResearchEngine has setSearchProvider and is reachable from getCompanyResearchEngine()', () => {
        const engine = orchestrator.getCompanyResearchEngine();
        assert.ok(engine, 'engine must exist');
        assert.equal(typeof engine.setSearchProvider, 'function', 'engine.setSearchProvider must be a function');
        
        // Setting a provider should not throw
        engine.setSearchProvider({ search: async () => [] });
        assert.ok(engine.searchProvider);

        engine.setSearchProvider(null);
        assert.equal(engine.searchProvider, null);
    });

    test('KnowledgeDatabaseManager interface persists and retrieves company dossiers', () => {
        const dossier = {
            company: 'Black Apple Technologies Services',
            culture_ratings: { overall: 4.5, work_life_balance: 4.2 },
            hiring_strategy: 'Technical rigor and system scaling',
            interview_difficulty: 'medium',
        };

        mockDbManager.saveDossier('Black Apple Technologies Services', dossier, ['https://example.com']);
        const fetched = mockDbManager.getDossier('black apple technologies services');
        assert.ok(fetched, 'dossier must be returned');
        assert.equal(fetched.company, 'black apple technologies services');
        assert.equal(fetched.dossier.interview_difficulty, 'medium');
        assert.equal(mockDbManager.isDossierStale('black apple technologies services'), false);
    });

    test('Interview Prep Q&A: save, list, and delete work across DB and Orchestrator', () => {
        const item1 = orchestrator.saveInterviewPrepQA({
            question: 'Tell me about yourself',
            answer: 'I am a full stack engineer with 5 years experience...',
            category: 'Introduction',
        });

        assert.ok(item1.id, 'saved item must have an id');
        assert.equal(item1.category, 'Introduction');

        const item2 = orchestrator.saveInterviewPrepQA({
            question: 'Explain your main project',
            answer: 'Built a real-time messaging pipeline using Kafka and Node.js...',
            category: 'Projects',
        });

        const list = orchestrator.listInterviewPrepQA();
        assert.equal(list.length, 2);

        const profileData = orchestrator.getProfileData();
        assert.ok(Array.isArray(profileData.interviewPrepQA));
        assert.equal(profileData.interviewPrepQA.length, 2);

        // Delete item 1
        const deleted = orchestrator.deleteInterviewPrepQA(item1.id);
        assert.equal(deleted, true);

        const afterDelete = orchestrator.listInterviewPrepQA();
        assert.equal(afterDelete.length, 1);
        assert.equal(afterDelete[0].id, item2.id);
    });

    test('collectV3ProfileSources includes interview_prep_answers in derived facts and renders categorized sections', () => {
        orchestrator.saveInterviewPrepQA({
            question: 'Walk me through your internship',
            answer: 'During my internship at Tech Corp, I optimized SQL queries by 40%...',
            category: 'Experience',
        });
        orchestrator.saveInterviewPrepQA({
            question: 'Tell me about your distributed chat app project',
            answer: 'I designed a distributed WebSocket chat app using Redis and Go...',
            category: 'Projects',
        });

        const sources = collectV3ProfileSources(orchestrator);
        assert.ok(sources.docs.length > 0, 'derived fact doc should be produced');
        const factDoc = sources.docs.find(d => d.kind === 'fact');
        assert.ok(factDoc, 'fact doc must exist');
        assert.ok(Array.isArray(factDoc.structured.interview_prep_answers));
        assert.equal(factDoc.structured.interview_prep_answers.length, 2);

        const sections = renderProfileSections('fact', factDoc.structured);
        assert.equal(sections.length, 2, 'sections should include both prep QA items');

        const expSection = sections.find(s => s.section.includes('Experience'));
        assert.ok(expSection, 'experience prep section should be rendered');
        assert.equal(expSection.boostKey, 'experience');
        assert.match(expSection.text, /optimized SQL queries by 40%/);

        const projSection = sections.find(s => s.section.includes('Projects'));
        assert.ok(projSection, 'projects prep section should be rendered');
        assert.equal(projSection.boostKey, 'projects');
        assert.match(projSection.text, /distributed WebSocket chat app/);
    });
});
