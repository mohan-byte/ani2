const express = require('express');
const Project = require('../models/Project');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Route 1: Get list of local assets (images) dynamically for the client
router.get('/assets', (req, res) => {
    const assetPath = path.join(__dirname, '../public/assets/characters');
    
    fs.readdir(assetPath, (err, files) => {
        if (err) return res.status(500).json({ message: "Failed to read assets directory." });
        
        const assets = files
            .filter(file => file.endsWith('.png') || file.endsWith('.svg') || file.endsWith('.jpg'))
            .map(file => ({
                name: file.split('.')[0],
                type: 'character',
                path: `/assets/characters/${file}`
            }));
        res.json(assets);
    });
});


// Route 2: GET all projects (List view)
router.get('/projects', async (req, res) => {
    try {
        const projects = await Project.find({}, 'projectName duration lastModified');
        res.status(200).json(projects);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching projects: ' + err.message });
    }
});

// Route 3: GET a single project by ID (Load animation data)
router.get('/projects/:id', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) return res.status(404).json({ message: 'Project not found' });
        res.status(200).json(project);
    } catch (err) {
        res.status(500).json({ message: 'Error loading project: ' + err.message });
    }
});

// Route 4: POST a new project (Create operation)
router.post('/projects', async (req, res) => {
    const project = new Project(req.body);
    try {
        const newProject = await project.save();
        res.status(201).json(newProject); 
    } catch (err) {
        res.status(400).json({ message: 'Error creating project: ' + err.message });
    }
});

// Route 5: PUT to update an existing project (Update operation)
router.put('/projects/:id', async (req, res) => {
    try {
        const updatedProject = await Project.findByIdAndUpdate(
            req.params.id, 
            { $set: { ...req.body, lastModified: Date.now() } },
            { new: true, runValidators: true }
        );
        if (!updatedProject) return res.status(404).json({ message: 'Project not found' });
        res.status(200).json(updatedProject);
    } catch (err) {
        res.status(400).json({ message: 'Error updating project: ' + err.message });
    }
});

// Route 6: DELETE a project
router.delete('/projects/:id', async (req, res) => {
    try {
        const result = await Project.findByIdAndDelete(req.params.id);
        if (!result) return res.status(404).json({ message: 'Project not found' });
        res.status(200).json({ message: 'Project deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting project: ' + err.message });
    }
});

module.exports = router;