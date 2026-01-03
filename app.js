const express = require("express")
const app = express()
const jwt = require("jsonwebtoken")
const path = require("path")
const cookieParser = require("cookie-parser")
const bcrypt = require("bcrypt")
const usermodel = require("./db")
const postmodel = require("./db2")
app.set("view engine","ejs")
app.use(express.json())
app.use(express.urlencoded({extended : true}))
app.use(express.static(path.join(__dirname,"public")))
app.use(cookieParser())




function isLoggedIn(req,res,next){
    if(req.cookies.token == ""){
        return res.redirect("/login")
    }
    else{
        let data = jwt.verify(req.cookies.token,"secret")
        req.user = data
        next()
    }
}
app.get("/",function(req,res){
    res.render("index")
})
app.post("/register",async function(req,res){
    let {username,name,age,email,password} = req.body
    let user = await usermodel.findOne({email : email})
    if(user){
        return res.send("already hava account")
    }
    bcrypt.genSalt(10,function(err,salt){
        bcrypt.hash(password,salt,async function(err,hash){
            let user = await usermodel.create({
                username : username,
                name : name,
                age : age,
                email : email,
                password : hash
            })
            let token = jwt.sign({email : email},"secret")
            res.cookie("token",token)
            res.send("register")
        })
    })


})
app.get("/login",function(req,res){
    res.render("login")
})
app.post("/k",async function(req,res){
    let {email,password} = req.body
    
    let user = await usermodel.findOne({email : email})
    if(!user){
        return res.send("something went wrong")
    }
    bcrypt.compare(password,user.password,function(err,result){
        if(result){
            let token = jwt.sign({email : email},"secret")
            res.cookie("token",token)
            
            res.redirect("/profile")
        }
        else{
           res.send("some thing went wrong")
        }
    })
})
app.get("/logout",function(req,res){
    res.cookie("token","")
    res.redirect("/login")
})
app.get("/profile",isLoggedIn,async function(req,res){
    let user = await usermodel.findOne({email : req.user.email}).populate("posts")
    
    res.render("profile",{user : user})
})
app.post("/a",isLoggedIn,async function(req,res){
    let user = await usermodel.findOne({email : req.user.email})
    let post = await postmodel.create({
        postdata : req.body.postdata,
        user : user._id
    })
    user.posts.push(post._id)
    await user.save()
    
    res.redirect("/profile")

    
})
app.get("/like/:id",isLoggedIn,async function(req,res){
    let post = await postmodel.findOne({_id : req.params.id}).populate("user")
    let user = await usermodel.findOne({email : req.user.email})
    if(post.likes.indexOf(user._id) == -1 ){
        post.likes.push(user._id)
        
    }
    else{
        post.likes.splice(post.likes.indexOf(user._id),1)
    }
    await post.save()
    res.redirect("/profile")
   
})
app.get("/like2/:id",isLoggedIn,async function(req,res){
    let post = await postmodel.findOne({_id : req.params.id}).populate("user").sort({date : -1})
    let user = await usermodel.findOne({email : req.user.email})
    if(post.likes.indexOf(user._id) == -1 ){
        post.likes.push(user._id)
        
    }
    else{
        post.likes.splice(post.likes.indexOf(user._id),1)
    }
    await post.save()
    res.redirect("/feed")
   
})
app.get("/edit/:id",isLoggedIn,async function(req,res){
    let post = await postmodel.findOne({_id : req.params.id})
   
    res.render("edit",{post : post})
})

app.get("/kiiii",function(req,res){
    res.render("kiii")
})

app.get("/feed",isLoggedIn,async function(req,res){
    let posts = await postmodel.find().populate("user").sort({date : -1})
    let user = await usermodel.findOne({email : req.user.email})
    
    res.render("feed",{posts : posts,user : user})
})
app.listen(3000)